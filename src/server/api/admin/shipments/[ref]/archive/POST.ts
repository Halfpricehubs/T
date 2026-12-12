import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { writeAudit } from '@/server/lib/audit';
import { loadShipmentForAdmin } from '@/server/lib/access';

export default async function handler(req: Request<{ ref: string }>, res: Response) {
  try {
    const s = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!s) return;
    const archived = (req.body as { archived?: boolean })?.archived !== false;
    await db.update(shipments).set({ isArchived: archived ? 1 : 0, archivedAt: archived ? new Date() : null }).where(eq(shipments.id, s.id));
    await writeAudit({ req, action: archived ? 'shipment.archived' : 'shipment.unarchived', category: 'shipment', entity: 'shipment', entityId: s.transvRef });
    res.json({ ok: true, archived });
  } catch (err) {
    res.status(500).json({ error: 'Failed to archive shipment', message: String(err) });
  }
}
