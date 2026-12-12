import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { user, session } from '@/server/db/schema';
import { count, eq } from 'drizzle-orm';
import { getSetupAuth } from '@/lib/auth/auth';
import { seedDefaultCouriers } from '@/server/lib/couriers-seed';

export default async function handler(req: Request, res: Response) {
  try {
    const { name, email, password } = req.body as { name?: string; email?: string; password?: string };
    if (!email || !password || !name) {
      res.status(400).json({ error: 'name, email, and password are required.' });
      return;
    }
    if (password.length < 10) {
      res.status(400).json({ error: 'Password must be at least 10 characters.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const [adminRow] = await db.select({ value: count() }).from(user).where(eq(user.isAdmin, true));
    if ((adminRow?.value ?? 0) > 0) {
      res.status(403).json({ error: 'Setup already complete. An administrator already exists.' });
      return;
    }

    const [userRow] = await db.select({ value: count() }).from(user);
    const existingUsers = userRow?.value ?? 0;
    let accountId: string;

    if (existingUsers === 0) {
      const result = await getSetupAuth().api.signUpEmail({
        body: { name: name.trim(), email: normalizedEmail, password },
      });
      if (!result?.user?.id) {
        res.status(500).json({ error: 'Account creation failed.' });
        return;
      }
      accountId = result.user.id;
    } else if (existingUsers === 1) {
      // Recover the single account left behind by an interrupted first setup.
      // Password verification proves control of that account before promotion.
      try {
        const result = await getSetupAuth().api.signInEmail({
          body: { email: normalizedEmail, password },
        });
        if (!result?.user?.id) {
          res.status(401).json({ error: 'The email or password does not match the account from the earlier setup attempt.' });
          return;
        }
        accountId = result.user.id;
      } catch {
        res.status(401).json({ error: 'The email or password does not match the account from the earlier setup attempt.' });
        return;
      }
    } else {
      res.status(409).json({
        error: 'Setup needs manual review because multiple user accounts exist but no administrator is active.',
      });
      return;
    }

    await db.update(user)
      .set({ isAdmin: true, role: 'super_admin', accountStatus: 'active' })
      .where(eq(user.id, accountId));

    // Remove any temporary or stale sessions created during the interrupted setup.
    await db.delete(session).where(eq(session.userId, accountId));

    try {
      await seedDefaultCouriers();
    } catch (seedError) {
      console.error('setup.default_courier_seed_failed', seedError instanceof Error ? seedError.message : String(seedError));
    }

    res.status(201).json({ ok: true, message: 'Super Administrator account created successfully.' });
  } catch (err) {
    console.error('admin.setup_failed', err instanceof Error ? err.message : String(err));
    res.status(500).json({ error: 'Setup failed. Please try again.' });
  }
}
