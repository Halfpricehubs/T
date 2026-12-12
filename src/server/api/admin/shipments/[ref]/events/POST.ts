import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, trackingEvents, customStatuses } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { getAdmin } from '@/server/admin-guard';
import { loadShipmentForAdmin } from '@/server/lib/access';
import { parseEventBody } from '@/server/lib/event-fields';
import { getSettings } from '@/server/lib/settings';
import { writeAudit } from '@/server/lib/audit';
import { triggerAutoNotification } from '@/server/lib/auto-notify';

export default async function handler(req: Request<{ ref: string }>, res: Response) {
  try {
    const admin = getAdmin(req);
    const s = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!s) return;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const settings = await getSettings();
    const custom = await db.select({ key: customStatuses.key }).from(customStatuses).where(eq(customStatuses.isActive, 1));
    const { values, errors } = parseEventBody(body, { partial: false, extraStatuses: custom.map((c) => c.key), defaultTimeZone: settings.default_timezone });

    const isPublic = values.isPublic === undefined ? 1 : (values.isPublic as number);
    // A private internal note is not a shipment status change
    const setAsCurrent = body.setAsCurrent === true && isPublic === 1;
    if (body.setAsCurrent === true && isPublic === 0) errors.push('A private internal note cannot be used as the current shipment status.');
    if (setAsCurrent && (values.status === 'update' || values.status === 'internal_note')) errors.push('Choose a real shipment status to set it as the current status.');
    if (errors.length) { res.status(400).json({ error: errors[0], errors }); return; }

    const [result] = await db.insert(trackingEvents).values({
      ...(values as Partial<typeof trackingEvents.$inferInsert>),
      shipmentId: s.id,
      isPublic,
      createdBy: admin.id,
      createdByName: admin.name,
    } as typeof trackingEvents.$inferInsert);

    await writeAudit({ req, action: isPublic ? 'event.created' : 'event.internal_note_created', category: 'event', entity: 'shipment', entityId: s.transvRef, next: { eventId: result.insertId, title: values.title, status: values.status, eventTime: values.eventTime, isPublic } });

    let statusUpdated = false;
    if (setAsCurrent && values.status !== s.status) {
      const patch: Partial<typeof shipments.$inferInsert> = { status: String(values.status) };
      if (values.status === 'delivered') {
        if (!s.actualDeliveryDate) patch.actualDeliveryDate = (values.eventDate as string) ?? null;
        if (!s.actualDeliveryTime) patch.actualDeliveryTime = (values.eventClock as string) ?? null;
      }
      await db.update(shipments).set(patch).where(eq(shipments.id, s.id));
      await writeAudit({ req, action: 'shipment.status_changed', category: 'status', entity: 'shipment', entityId: s.transvRef, previous: { status: s.status }, next: { status: values.status }, detail: 'Set from tracking event' });
      statusUpdated = true;
      const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
      void triggerAutoNotification({ shipmentId: s.id, transvRef: s.transvRef, newStatus: String(values.status), baseUrl: `${proto}://${req.get('host')}` });
    } else {
      // Touch the shipment so "last updated" reflects the new event
      await db.update(shipments).set({ updatedAt: new Date() }).where(eq(shipments.id, s.id));
    }
    res.status(201).json({ ok: true, id: result.insertId, statusUpdated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add tracking event', message: String(err) });
  }
}
