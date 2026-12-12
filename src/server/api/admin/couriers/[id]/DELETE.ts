import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { couriers, shipments } from '@/server/db/schema';
import { eq, count } from 'drizzle-orm';
import { writeAudit } from '@/server/lib/audit';

/** Only custom couriers with no shipments can be deleted. Otherwise the courier must be deactivated so history is kept. */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid ID' }); return; }
    const [c] = await db.select().from(couriers).where(eq(couriers.id, id));
    if (!c) { res.status(404).json({ error: 'Courier not found' }); return; }
    if (c.isBuiltIn) { res.status(409).json({ error: 'Built-in couriers cannot be deleted. Deactivate it instead.' }); return; }
    const [{ n }] = await db.select({ n: count() }).from(shipments).where(eq(shipments.courierId, id));
    if (Number(n) > 0) {
      res.status(409).json({ error: `This courier is used by ${n} shipment(s) and cannot be deleted. Deactivate it instead; shipment history is preserved.` });
      return;
    }
    await db.delete(couriers).where(eq(couriers.id, id));
    await writeAudit({ req, action: 'courier.deleted', category: 'deletion', entity: 'courier', entityId: id, previous: { ...c, logoUrl: c.logoUrl ? '[logo]' : null } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete courier', message: String(err) });
  }
}
