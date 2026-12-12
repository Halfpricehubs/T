import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, trackingEvents } from '@/server/db/schema';
import { and, eq } from 'drizzle-orm';
import { loadShipmentForAdmin } from '@/server/lib/access';
import { writeAudit } from '@/server/lib/audit';

/** Deletes an event; requires ?confirm=true. The deleted event is preserved in the audit log. */
export default async function handler(req: Request<{ ref: string; eventId: string }>, res: Response) {
  try {
    const s = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!s) return;
    const eventId = parseInt(req.params.eventId, 10);
    if (Number.isNaN(eventId)) { res.status(400).json({ error: 'Invalid event ID' }); return; }
    if (req.query.confirm !== 'true') { res.status(400).json({ error: 'Deleting an event must be confirmed.' }); return; }
    const [existing] = await db.select().from(trackingEvents).where(and(eq(trackingEvents.id, eventId), eq(trackingEvents.shipmentId, s.id)));
    if (!existing) { res.status(404).json({ error: 'Event not found' }); return; }
    await writeAudit({ req, action: 'event.deleted', category: 'deletion', entity: 'shipment', entityId: s.transvRef, previous: existing });
    await db.delete(trackingEvents).where(eq(trackingEvents.id, eventId));
    await db.update(shipments).set({ updatedAt: new Date() }).where(eq(shipments.id, s.id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete event', message: String(err) });
  }
}
