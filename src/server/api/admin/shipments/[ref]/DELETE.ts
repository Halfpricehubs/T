import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, trackingEvents, notificationLogs } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { writeAudit } from '@/server/lib/audit';
import { loadShipmentForAdmin } from '@/server/lib/access';

/** Permanently deletes a shipment. Requires ?confirm=<reference>. A full snapshot goes to the audit log first. */
export default async function handler(req: Request<{ ref: string }>, res: Response) {
  try {
    const s = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!s) return;
    if (req.query.confirm !== s.transvRef) {
      res.status(400).json({ error: 'Deletion must be confirmed with the shipment reference.' });
      return;
    }
    const events = await db.select().from(trackingEvents).where(eq(trackingEvents.shipmentId, s.id));
    // Audit first: if the delete later fails, the log still shows the attempt; if it succeeds the snapshot is preserved
    await writeAudit({ req, action: 'shipment.deleted', category: 'deletion', entity: 'shipment', entityId: s.transvRef, previous: { shipment: s, events } });
    await db.transaction(async (tx) => {
      await tx.delete(notificationLogs).where(eq(notificationLogs.shipmentId, s.id));
      await tx.delete(trackingEvents).where(eq(trackingEvents.shipmentId, s.id));
      await tx.delete(shipments).where(eq(shipments.id, s.id));
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete shipment', message: String(err) });
  }
}
