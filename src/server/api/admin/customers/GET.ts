import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { customers, shipments } from '@/server/db/schema';
import { eq, like, or, count, desc, and } from 'drizzle-orm';

export default async function handler(req: Request, res: Response) {
  try {
    const { search = '', archived = '0', page = '1', limit = '20' } = req.query as Record<string, string>;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * pageSize;
    const showArchived = archived === '1';

    const baseWhere = eq(customers.isArchived, showArchived ? 1 : 0);

    const searchWhere = search.trim()
      ? or(
          like(customers.fullName, `%${search}%`),
          like(customers.companyName, `%${search}%`),
          like(customers.email, `%${search}%`),
          like(customers.country, `%${search}%`),
          like(customers.city, `%${search}%`),
        )
      : undefined;

    const where = searchWhere ? and(baseWhere, searchWhere) : baseWhere;

    const [rows, [{ total }]] = await Promise.all([
      db.select({
        id: customers.id,
        fullName: customers.fullName,
        companyName: customers.companyName,
        email: customers.email,
        phone: customers.phone,
        city: customers.city,
        country: customers.country,
        isArchived: customers.isArchived,
        createdAt: customers.createdAt,
      })
        .from(customers)
        .where(where)
        .orderBy(desc(customers.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ total: count() }).from(customers).where(where),
    ]);

    // Attach shipment counts
    const ids = rows.map((r) => r.id);
    let shipmentCounts: Record<number, number> = {};
    if (ids.length > 0) {
      const counts = await db
        .select({ customerId: shipments.customerId, cnt: count() })
        .from(shipments)
        .where(or(...ids.map((id) => eq(shipments.customerId, id))))
        .groupBy(shipments.customerId);
      for (const c of counts) {
        if (c.customerId !== null) shipmentCounts[c.customerId] = c.cnt;
      }
    }

    const enriched = rows.map((r) => ({ ...r, shipmentCount: shipmentCounts[r.id] ?? 0 }));

    res.json({
      customers: enriched,
      pagination: { page: pageNum, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch customers', message: String(err) });
  }
}
