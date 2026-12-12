import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, couriers, customStatuses } from '@/server/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { parseShipmentBody } from '@/server/lib/shipment-fields';
import { writeAudit, diffFields } from '@/server/lib/audit';
import { triggerAutoNotification } from '@/server/lib/auto-notify';
import { loadShipmentForAdmin } from '@/server/lib/access';

export default async function handler(req: Request<{ ref: string }>, res: Response) {
  try {
    const existing = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!existing) return;
    const body = (req.body ?? {}) as Record<string, unknown>;

    // Turning a draft into a live shipment applies full validation
    const stillDraft = (body.status ?? existing.status) === 'draft' && body.publish !== true;
    const custom = await db.select({ key: customStatuses.key }).from(customStatuses).where(eq(customStatuses.isActive, 1));
    const merged = { ...existing, ...body } as Record<string, unknown>;
    // Full required-field validation applies when publishing a draft; otherwise only the fields being changed are validated
    const publishing = existing.status === 'draft' && !stillDraft;
    const { values, errors } = parseShipmentBody(publishing ? merged : body, { partial: !publishing, draft: stillDraft, extraStatuses: custom.map((c) => c.key) });
    if (!stillDraft && existing.status === 'draft' && (!values.status || values.status === 'draft')) values.status = 'registered';
    if (body.publish === true && existing.status === 'draft' && (!values.status || values.status === 'draft')) values.status = 'registered';

    const newCourierId = values.courierId !== undefined ? (values.courierId as number | null) : existing.courierId;
    const courierChanged = values.courierId !== undefined && newCourierId !== existing.courierId;

    // Changing the courier requires explicit confirmation; history is kept untouched
    if (courierChanged && body.confirmCourierChange !== true) {
      res.status(409).json({ error: 'Changing the courier requires confirmation. Existing tracking history will be preserved.', needsConfirmation: 'courier' });
      return;
    }
    if (courierChanged && newCourierId) {
      const [c] = await db.select({ id: couriers.id, isActive: couriers.isActive }).from(couriers).where(eq(couriers.id, newCourierId));
      if (!c) errors.push('The selected courier does not exist.');
      else if (!c.isActive) errors.push('The selected courier is inactive.');
    }
    const trackingNo = values.courierTrackingNumber !== undefined ? values.courierTrackingNumber : existing.courierTrackingNumber;
    if (trackingNo && newCourierId && (values.courierTrackingNumber !== undefined || courierChanged)) {
      const [dup] = await db.select({ ref: shipments.transvRef }).from(shipments)
        .where(and(eq(shipments.courierId, newCourierId), eq(shipments.courierTrackingNumber, trackingNo as string), ne(shipments.id, existing.id)));
      if (dup) errors.push(`That tracking number is already used for this courier (shipment ${dup.ref}).`);
    }
    if (errors.length) {
      res.status(400).json({ error: errors[0], errors });
      return;
    }

    const diff = diffFields(existing as unknown as Record<string, unknown>, values);
    if (!diff) {
      res.json({ ok: true, unchanged: true });
      return;
    }
    await db.update(shipments).set(values as Partial<typeof shipments.$inferInsert>).where(eq(shipments.id, existing.id));

    const statusChanged = values.status !== undefined && values.status !== existing.status;
    if (courierChanged) {
      await writeAudit({ req, action: 'shipment.courier_changed', category: 'shipment', entity: 'shipment', entityId: existing.transvRef, previous: { courierId: existing.courierId }, next: { courierId: newCourierId } });
    }
    if (statusChanged) {
      await writeAudit({ req, action: 'shipment.status_changed', category: 'status', entity: 'shipment', entityId: existing.transvRef, previous: { status: existing.status }, next: { status: values.status } });
    }
    const { courierId: _c, status: _s, ...rest } = diff.next as Record<string, unknown>;
    if (Object.keys(rest).length) {
      const { courierId: _pc, status: _ps, ...prevRest } = diff.previous as Record<string, unknown>;
      await writeAudit({ req, action: 'shipment.updated', category: 'shipment', entity: 'shipment', entityId: existing.transvRef, previous: prevRest, next: rest });
    }

    if (statusChanged) {
      const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
      void triggerAutoNotification({ shipmentId: existing.id, transvRef: existing.transvRef, newStatus: String(values.status), baseUrl: `${proto}://${req.get('host')}` });
    }
    res.json({ ok: true });
  } catch (err) {
    if ((err as { code?: string }).code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: 'That courier tracking number is already used for this courier.' });
      return;
    }
    res.status(500).json({ error: 'Failed to update shipment', message: String(err) });
  }
}
