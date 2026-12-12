import type { Request, Response } from 'express';
import { seedDefaultCouriers } from '@/server/lib/couriers-seed';
import { writeAudit } from '@/server/lib/audit';

export default async function handler(req: Request, res: Response) {
  try {
    const added = await seedDefaultCouriers();
    if (added) await writeAudit({ req, action: 'courier.defaults_seeded', category: 'courier', entity: 'courier', detail: `${added} built-in couriers added` });
    res.json({ ok: true, added });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add default couriers', message: String(err) });
  }
}
