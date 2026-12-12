import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { customStatuses } from '@/server/db/schema';
import { asc } from 'drizzle-orm';

export default async function handler(_req: Request, res: Response) {
  try {
    const rows = await db.select().from(customStatuses).orderBy(asc(customStatuses.label));
    res.json({ statuses: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch statuses', message: String(err) });
  }
}
