import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { couriers, shipments } from '@/server/db/schema';
import { eq, count } from 'drizzle-orm';

export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid ID' }); return; }

    const [courier] = await db.select().from(couriers).where(eq(couriers.id, id));
    if (!courier) { res.status(404).json({ error: 'Courier not found' }); return; }

    const [stats] = await db
      .select({ total: count() })
      .from(shipments)
      .where(eq(shipments.courierId, id));

    res.json({ courier, shipmentCount: stats?.total ?? 0 });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch courier', message: String(err) });
  }
}
