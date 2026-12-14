import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, customStatuses, trackingEvents } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { SELECTABLE_STATUSES } from '@/lib/shipment-status';
import { writeAudit } from '@/server/lib/audit';
import { triggerAutoNotification } from '@/server/lib/auto-notify';
import { loadShipmentForAdmin } from '@/server/lib/access';
import { getAdmin } from '@/server/admin-guard';

/** Change the current status and optionally add a public tracking update. */
export default async function handler(req: Request<{ ref: string }>, res: Response) {
  try {
    const s = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!s) return;
    const body = (req.body ?? {}) as { status?: string; additionalMessage?: string };
    const status = String(body.status ?? '');
    const additionalMessage = String(body.additionalMessage ?? '').trim().slice(0, 5000);
    const custom = await db.select({ key: customStatuses.key }).from(customStatuses).where(eq(customStatuses.isActive, 1));
    if (![...SELECTABLE_STATUSES, ...custom.map((c) => c.key)].includes(status)) {
      res.status(400).json({ error: 'Unknown shipment status.' });
      return;
    }
    if (status === s.status && !additionalMessage) { res.json({ ok: true, unchanged: true }); return; }
    const admin = getAdmin(req);
    if (status !== s.status) {
      const patch: Partial<typeof shipments.$inferInsert> = { status };
      if (status === 'delivered' && !s.actualDeliveryDate) patch.actualDeliveryDate = new Date().toISOString().slice(0, 10);
      await db.update(shipments).set(patch).where(eq(shipments.id, s.id));
      await writeAudit({ req, action: 'shipment.status_changed', category: 'status', entity: 'shipment', entityId: s.transvRef, previous: { status: s.status }, next: { status, additionalMessage: additionalMessage || undefined } });
    }
    if (additionalMessage) {
      await db.insert(trackingEvents).values({
        shipmentId: s.id,
        title: status.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        status,
        description: additionalMessage,
        isPublic: 1,
        eventTime: new Date(),
        createdBy: admin.id,
        createdByName: admin.name ?? admin.email,
      });
    }
    if (status !== s.status) {
      const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
      void triggerAutoNotification({ shipmentId: s.id, transvRef: s.transvRef, newStatus: status, baseUrl: `${proto}://${req.get('host')}`, customBodyNote: additionalMessage || undefined });
    }
    res.json({ ok: true, eventAdded: Boolean(additionalMessage) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status', message: String(err) });
  }
}
