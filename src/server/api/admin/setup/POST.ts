import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { user } from '@/server/db/schema';
import { count, eq } from 'drizzle-orm';
import { getSetupAuth } from '@/lib/auth/auth';
import { seedDefaultCouriers } from '@/server/lib/couriers-seed';

export default async function handler(req: Request, res: Response) {
  try {
    // Only allow setup when zero users exist
    const [row] = await db.select({ value: count() }).from(user);
    if ((row?.value ?? 0) > 0) {
      res.status(403).json({ error: 'Setup already complete. Admin account already exists.' });
      return;
    }
    const { name, email, password } = req.body as { name?: string; email?: string; password?: string };
    if (!email || !password || !name) { res.status(400).json({ error: 'name, email, and password are required.' }); return; }
    if (password.length < 10) { res.status(400).json({ error: 'Password must be at least 10 characters.' }); return; }

    const result = await getSetupAuth().api.signUpEmail({ body: { name, email, password } });
    if (!result?.user?.id) { res.status(500).json({ error: 'Account creation failed.' }); return; }

    // First account becomes the Super Administrator
    await db.update(user).set({ isAdmin: true, role: 'super_admin', accountStatus: 'active' }).where(eq(user.id, result.user.id));
    await seedDefaultCouriers();
    res.status(201).json({ ok: true, message: 'Super Administrator account created successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Setup failed', message: String(err) });
  }
}
