import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { couriers } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { validateLogo } from '@/server/lib/logo';
import { writeAudit } from '@/server/lib/audit';

export default async function handler(req: Request, res: Response) {
  try {
    const b = (req.body ?? {}) as Record<string, string | undefined>;
    const name = b.name?.trim();
    const code = b.code?.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    if (!name || !code) { res.status(400).json({ error: 'Name and code are required.' }); return; }
    if (name.length > 255 || code.length > 50) { res.status(400).json({ error: 'Name or code is too long.' }); return; }
    if (b.website && !/^https?:\/\/\S+$/i.test(b.website.trim())) { res.status(400).json({ error: 'Website must start with http:// or https://' }); return; }
    if (b.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.contactEmail.trim())) { res.status(400).json({ error: 'Contact email is not valid.' }); return; }
    const logo = validateLogo(b.logoUrl);
    if (!logo.ok) { res.status(400).json({ error: logo.error }); return; }

    const [existing] = await db.select({ id: couriers.id }).from(couriers).where(eq(couriers.code, code));
    if (existing) { res.status(409).json({ error: `Courier code "${code}" is already in use.` }); return; }

    const [result] = await db.insert(couriers).values({
      name, code,
      description: b.description?.trim() || null,
      website: b.website?.trim() || null,
      logoUrl: logo.value,
      contactEmail: b.contactEmail?.trim() || null,
      contactPhone: b.contactPhone?.trim() || null,
      notes: b.notes?.trim() || null,
      isBuiltIn: 0,
      isActive: b.isActive === '0' || (b as { isActive?: unknown }).isActive === 0 ? 0 : 1,
    });
    await writeAudit({ req, action: 'courier.created', category: 'courier', entity: 'courier', entityId: result.insertId, next: { name, code } });
    res.status(201).json({ ok: true, id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create courier', message: String(err) });
  }
}
