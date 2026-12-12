import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { couriers, shipments } from '@/server/db/schema';
import { asc, count } from 'drizzle-orm';
import { seedDefaultCouriers } from '@/server/lib/couriers-seed';

export default async function handler(_req: Request, res: Response) {
  try {
    // First visit: make sure the 18 built-in carriers exist (idempotent)
    await seedDefaultCouriers();
    const rows = await db.select().from(couriers).orderBy(asc(couriers.name));
    const usage = await db.select({ courierId: shipments.courierId, n: count() }).from(shipments).groupBy(shipments.courierId);
    const byId = new Map(usage.map((u) => [u.courierId, Number(u.n)]));
    res.json({ couriers: rows.map((c) => ({ ...c, shipmentCount: byId.get(c.id) ?? 0 })) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch couriers', message: String(err) });
  }
}
