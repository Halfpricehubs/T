import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { customers } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { writeAudit } from '@/server/lib/audit';

export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid ID' }); return; }

    const { isArchived } = req.body as { isArchived?: number };
    if (isArchived !== 0 && isArchived !== 1) {
      res.status(400).json({ error: 'isArchived must be 0 or 1.' });
      return;
    }

    const [existing] = await db.select({ id: customers.id }).from(customers).where(eq(customers.id, id));
    if (!existing) { res.status(404).json({ error: 'Customer not found' }); return; }

    await db.update(customers).set({ isArchived }).where(eq(customers.id, id));
    await writeAudit({ req, action: isArchived ? 'customer.archived' : 'customer.unarchived', category: 'customer', entity: 'customer', entityId: id });
    res.json({ ok: true, isArchived });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update customer', message: String(err) });
  }
}
