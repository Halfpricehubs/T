import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, trackingEvents, customStatuses } from '@/server/db/schema';
import { and, eq } from 'drizzle-orm';
import { loadShipmentForAdmin } from '@/server/lib/access';
import { parseEventBody } from '@/server/lib/event-fields';
import { getSettings } from '@/server/lib/settings';
import { writeAudit, diffFields } from '@/server/lib/audit';

/** Edits an event. Deliberately does NOT change the shipment's current status (spec 8.3). */
export default async function handler(req: Request<{ ref: string; eventId: string }>, res: Response) {
  try {
    const s = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!s) return;
    const eventId = parseInt(req.params.eventId, 10);
    if (Number.isNaN(eventId)) { res.status(400).json({ error: 'Invalid event ID' }); return; }
    // The event must belong to THIS shipment
    const [existing] = await db.select().from(trackingEvents).where(and(eq(trackingEvents.id, eventId), eq(trackingEvents.shipmentId, s.id)));
    if (!existing) { res.status(404).json({ error: 'Event not found' }); return; }

    const settings = await getSettings();
    const custom = await db.select({ key: customStatuses.key }).from(customStatuses).where(eq(customStatuses.isActive, 1));
    const { values, errors } = parseEventBody((req.body ?? {}) as Record<string, unknown>, {
      partial: true, extraStatuses: custom.map((c) => c.key), defaultTimeZone: settings.default_timezone,
      existing: { eventDate: existing.eventDate, eventClock: existing.eventClock, timeZone: existing.timeZone, eventTime: existing.eventTime },
    });
    if (errors.length) { res.status(400).json({ error: errors[0], errors }); return; }

    const diff = diffFields(existing as unknown as Record<string, unknown>, values);
    if (!diff) { res.json({ ok: true, unchanged: true }); return; }
    await db.update(trackingEvents).set(values as Partial<typeof trackingEvents.$inferInsert>).where(eq(trackingEvents.id, eventId));
    await db.update(shipments).set({ updatedAt: new Date() }).where(eq(shipments.id, s.id));
    await writeAudit({ req, action: 'event.updated', category: 'event', entity: 'shipment', entityId: s.transvRef, previous: { eventId, ...diff.previous }, next: { eventId, ...diff.next } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update event', message: String(err) });
  }
}
