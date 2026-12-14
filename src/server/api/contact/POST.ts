import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { supportMessages } from '@/server/db/schema';

export default async function handler(req: Request, res: Response) {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = String(body.name ?? '').trim().slice(0, 255);
    const email = String(body.email ?? '').trim().slice(0, 255);
    const subject = String(body.subject ?? '').trim().slice(0, 255);
    const message = String(body.message ?? '').trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !subject || message.length < 10 || message.length > 10000) {
      res.status(400).json({ error: 'Please provide a valid name, email, subject and message (10–10,000 characters).' });
      return;
    }
    await db.insert(supportMessages).values({ name, email, subject, message, status: 'unread' });
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error('[contact] message save failed', error);
    res.status(500).json({ error: 'We could not send your message. Please try again.' });
  }
}
