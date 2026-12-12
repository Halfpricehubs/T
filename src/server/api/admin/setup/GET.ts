import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { user } from '@/server/db/schema';
import { count } from 'drizzle-orm';

export default async function handler(_req: Request, res: Response) {
  try {
    const [row] = await db.select({ value: count() }).from(user);
    const needsSetup = (row?.value ?? 0) === 0;
    res.json({ needsSetup });
  } catch (err) {
    res.status(500).json({ error: 'Failed to check setup status', message: String(err) });
  }
}
