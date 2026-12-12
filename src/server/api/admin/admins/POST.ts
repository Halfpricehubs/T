import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { user } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { getAuth } from '@/lib/auth/auth';
import { ALL_ROLES } from '@/lib/permissions';
import { writeAudit } from '@/server/lib/audit';

/** Super Administrator creates a new administrator account with a role. */
export default async function handler(req: Request, res: Response) {
  try {
    const { name, email, password, role } = (req.body ?? {}) as Record<string, string | undefined>;
    if (!name?.trim() || !email?.trim() || !password) { res.status(400).json({ error: 'Name, email and password are required.' }); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { res.status(400).json({ error: 'Email address is not valid.' }); return; }
    if (password.length < 10) { res.status(400).json({ error: 'Password must be at least 10 characters.' }); return; }
    if (!role || !ALL_ROLES.includes(role as (typeof ALL_ROLES)[number])) { res.status(400).json({ error: 'Choose a valid role.' }); return; }
    const [dup] = await db.select({ id: user.id }).from(user).where(eq(user.email, email.trim().toLowerCase()));
    if (dup) { res.status(409).json({ error: 'An account with that email already exists.' }); return; }

    const result = await getAuth().api.signUpEmail({ body: { name: name.trim(), email: email.trim().toLowerCase(), password } });
    if (!result?.user?.id) { res.status(500).json({ error: 'Account creation failed.' }); return; }
    await db.update(user).set({ isAdmin: true, role, accountStatus: 'active' }).where(eq(user.id, result.user.id));
    await writeAudit({ req, action: 'admin.created', category: 'account', entity: 'admin', entityId: result.user.id, next: { email: email.trim().toLowerCase(), role } });
    res.status(201).json({ ok: true, id: result.user.id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create administrator', message: String(err) });
  }
}
