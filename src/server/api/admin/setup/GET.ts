import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { user } from '@/server/db/schema';
import { count, eq } from 'drizzle-orm';

export default async function handler(_req: Request, res: Response) {
  try {
    // Setup is complete only when an administrator exists. A partially
    // created non-admin account must not permanently lock the setup flow.
    const [row] = await db.select({ value: count() }).from(user).where(eq(user.isAdmin, true));
    const needsSetup = (row?.value ?? 0) === 0;
    res.json({ needsSetup });
  } catch (err) {
    res.status(500).json({ error: 'Failed to check setup status', message: String(err) });
  }
}
