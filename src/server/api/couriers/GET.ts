import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { couriers } from '@/server/db/schema';
import { asc, eq } from 'drizzle-orm';

/** Public: active carriers only, with only brand-safe fields (no contact details or internal notes). */
export default async function handler(_req: Request, res: Response) {
  try {
    const rows = await db
      .select({ id: couriers.id, name: couriers.name, code: couriers.code, logoUrl: couriers.logoUrl, website: couriers.website, description: couriers.description })
      .from(couriers)
      .where(eq(couriers.isActive, 1))
      .orderBy(asc(couriers.name));
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({ couriers: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load couriers', message: String(err) });
  }
}
