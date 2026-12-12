import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { customers, shipments, couriers } from '@/server/db/schema';
import { eq } from 'drizzle-orm';

export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid ID' }); return; }

    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    if (!customer) { res.status(404).json({ error: 'Customer not found' }); return; }

    const customerShipments = await db
      .select({
        id: shipments.id,
        transvRef: shipments.transvRef,
        status: shipments.status,
        description: shipments.description,
        estimatedDelivery: shipments.estimatedDelivery,
        createdAt: shipments.createdAt,
        courierName: couriers.name,
        courierCode: couriers.code,
      })
      .from(shipments)
      .leftJoin(couriers, eq(shipments.courierId, couriers.id))
      .where(eq(shipments.customerId, id))
      .orderBy(shipments.createdAt);

    res.json({ customer, shipments: customerShipments });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch customer', message: String(err) });
  }
}
