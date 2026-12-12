import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { couriers } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { writeAudit } from '@/server/lib/audit';

/** Activate / deactivate. Deactivation hides the courier from the public site and new shipments but keeps all history. */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid ID' }); return; }
    const { isActive } = req.body as { isActive?: number };
    if (isActive !== 0 && isActive !== 1) { res.status(400).json({ error: 'isActive must be 0 or 1.' }); return; }
    const [existing] = await db.select({ id: couriers.id, name: couriers.name, isActive: couriers.isActive }).from(couriers).where(eq(couriers.id, id));
    if (!existing) { res.status(404).json({ error: 'Courier not found' }); return; }
    await db.update(couriers).set({ isActive }).where(eq(couriers.id, id));
    await writeAudit({ req, action: isActive ? 'courier.activated' : 'courier.deactivated', category: 'courier', entity: 'courier', entityId: id, previous: { isActive: existing.isActive }, next: { isActive }, detail: existing.name });
    res.json({ ok: true, isActive });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update courier status', message: String(err) });
  }
}
