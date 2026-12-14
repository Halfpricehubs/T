import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { supportMessages } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { getAdmin } from '@/server/admin-guard';
import { writeAudit } from '@/server/lib/audit';

export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const admin = getAdmin(req);
    const id = Number(req.params.id);
    const status = String((req.body as { status?: string })?.status ?? '');
    if (!Number.isInteger(id) || id < 1 || !['unread', 'read', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid message or status.' });
      return;
    }
    const [existing] = await db.select({ id: supportMessages.id, status: supportMessages.status }).from(supportMessages).where(eq(supportMessages.id, id)).limit(1);
    if (!existing) { res.status(404).json({ error: 'Message not found.' }); return; }
    await db.update(supportMessages).set({ status }).where(eq(supportMessages.id, id));
    await writeAudit({ req, action: 'support_message.status_changed', category: 'notification', entity: 'support_message', entityId: String(id), previous: { status: existing.status }, next: { status }, detail: admin.email });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Could not update message.' });
  }
}
