import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { supportMessages } from '@/server/db/schema';
import { desc } from 'drizzle-orm';
import { getAdmin } from '@/server/admin-guard';

export default async function handler(req: Request, res: Response) {
  try {
    getAdmin(req);
    const messages = await db.select().from(supportMessages).orderBy(desc(supportMessages.createdAt)).limit(200);
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ error: 'Could not load support messages.' });
  }
}
