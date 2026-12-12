import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { couriers } from '@/server/db/schema';
import { eq, and, ne } from 'drizzle-orm';
import { validateLogo } from '@/server/lib/logo';
import { writeAudit, diffFields } from '@/server/lib/audit';

export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid ID' }); return; }
    const b = (req.body ?? {}) as Record<string, string | undefined>;
    const name = b.name?.trim();
    const code = b.code?.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    if (!name || !code) { res.status(400).json({ error: 'Name and code are required.' }); return; }
    if (b.website && !/^https?:\/\/\S+$/i.test(b.website.trim())) { res.status(400).json({ error: 'Website must start with http:// or https://' }); return; }
    if (b.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.contactEmail.trim())) { res.status(400).json({ error: 'Contact email is not valid.' }); return; }
    const logo = validateLogo(b.logoUrl);
    if (!logo.ok) { res.status(400).json({ error: logo.error }); return; }

    const [existing] = await db.select().from(couriers).where(eq(couriers.id, id));
    if (!existing) { res.status(404).json({ error: 'Courier not found' }); return; }
    const [conflict] = await db.select({ id: couriers.id }).from(couriers).where(and(eq(couriers.code, code), ne(couriers.id, id)));
    if (conflict) { res.status(409).json({ error: `Courier code "${code}" is already in use.` }); return; }

    const next = {
      name, code,
      description: b.description?.trim() || null,
      website: b.website?.trim() || null,
      logoUrl: logo.value,
      contactEmail: b.contactEmail?.trim() || null,
      contactPhone: b.contactPhone?.trim() || null,
      notes: b.notes?.trim() || null,
    };
    await db.update(couriers).set(next).where(eq(couriers.id, id));
    const diff = diffFields(existing as unknown as Record<string, unknown>, { ...next, logoUrl: next.logoUrl ? '[logo]' : null } as Record<string, unknown>);
    await writeAudit({ req, action: 'courier.updated', category: 'courier', entity: 'courier', entityId: id, previous: diff?.previous, next: diff?.next });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update courier', message: String(err) });
  }
}
