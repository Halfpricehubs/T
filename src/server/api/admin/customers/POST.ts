import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { customers } from '@/server/db/schema';
import { writeAudit } from '@/server/lib/audit';

export default async function handler(req: Request, res: Response) {
  try {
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

    const [result] = await db.insert(customers).values({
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
      isArchived: 0,
    });

    await writeAudit({ req, action: 'customer.created', category: 'customer', entity: 'customer', entityId: result.insertId, next: { fullName: fullName.trim() } });
    res.status(201).json({ ok: true, id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create customer', message: String(err) });
  }
}
