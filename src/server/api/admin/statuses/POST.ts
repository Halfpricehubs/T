import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { customStatuses } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { customStatusKey, STATUS_CONFIG } from '@/lib/shipment-status';
import { writeAudit } from '@/server/lib/audit';

export default async function handler(req: Request, res: Response) {
  try {
    const b = (req.body ?? {}) as { label?: string; description?: string; kind?: string };
    const label = b.label?.trim();
    if (!label || label.length > 120) { res.status(400).json({ error: 'A status label (max 120 characters) is required.' }); return; }
    const kind = ['active', 'completed', 'exception', 'terminal'].includes(b.kind ?? '') ? (b.kind as string) : 'active';
    const key = customStatusKey(label);
    if (key === 'custom_' || STATUS_CONFIG[key]) { res.status(400).json({ error: 'Please choose a different label.' }); return; }
    const [dup] = await db.select({ id: customStatuses.id }).from(customStatuses).where(eq(customStatuses.key, key));
    if (dup) { res.status(409).json({ error: 'A custom status with that label already exists.' }); return; }
    const [r] = await db.insert(customStatuses).values({ key, label, description: b.description?.trim().slice(0, 500) || null, kind });
    await writeAudit({ req, action: 'status.custom_created', category: 'settings', entity: 'status', entityId: key, next: { label, kind } });
    res.status(201).json({ ok: true, id: r.insertId, key });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create status', message: String(err) });
  }
}
