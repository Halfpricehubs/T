import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { customers } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { writeAudit, diffFields } from '@/server/lib/audit';

export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: 'Invalid ID' }); return; }

    const {
      fullName, companyName, email, phone,
      addressLine1, addressLine2, city, stateRegion, postalCode, country, notes,
    } = req.body as Record<string, string | undefined>;

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Email address is not valid.' });
      return;
    }
    if (!fullName?.trim()) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }

    const [existing] = await db.select().from(customers).where(eq(customers.id, id));
    if (!existing) { res.status(404).json({ error: 'Customer not found' }); return; }

    const next = {
      fullName: fullName.trim(),
      companyName: companyName?.trim() || null,
      email: email?.trim() || null,
      phone: phone?.trim() || null,
      addressLine1: addressLine1?.trim() || null,
      addressLine2: addressLine2?.trim() || null,
      city: city?.trim() || null,
      stateRegion: stateRegion?.trim() || null,
      postalCode: postalCode?.trim() || null,
      country: country?.trim() || null,
      notes: notes?.trim() || null,
    };
    await db.update(customers).set(next).where(eq(customers.id, id));
    const diff = diffFields(existing as unknown as Record<string, unknown>, next);
    await writeAudit({ req, action: 'customer.updated', category: 'customer', entity: 'customer', entityId: id, previous: diff?.previous, next: diff?.next });

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update customer', message: String(err) });
  }
}
