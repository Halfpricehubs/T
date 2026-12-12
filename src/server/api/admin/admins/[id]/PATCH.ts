import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { user, session } from '@/server/db/schema';
import { eq, and, count } from 'drizzle-orm';
import { getAdmin } from '@/server/admin-guard';
import { ALL_ROLES } from '@/lib/permissions';
import { writeAudit } from '@/server/lib/audit';

/** Change an administrator's role or enable/disable the account. Cannot demote/disable the last active Super Administrator. */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const me = getAdmin(req);
    const { role, accountStatus } = (req.body ?? {}) as { role?: string; accountStatus?: string };
    const [target] = await db.select().from(user).where(and(eq(user.id, req.params.id), eq(user.isAdmin, true)));
    if (!target) { res.status(404).json({ error: 'Administrator not found' }); return; }

    const patch: Partial<typeof user.$inferInsert> = {};
    if (role !== undefined) {
      if (!ALL_ROLES.includes(role as (typeof ALL_ROLES)[number])) { res.status(400).json({ error: 'Invalid role.' }); return; }
      patch.role = role;
    }
    if (accountStatus !== undefined) {
      if (!['active', 'disabled'].includes(accountStatus)) { res.status(400).json({ error: 'Invalid account status.' }); return; }
      patch.accountStatus = accountStatus;
    }
    if (!Object.keys(patch).length) { res.status(400).json({ error: 'Nothing to update.' }); return; }

    const losesSuper = target.role === 'super_admin' && target.accountStatus === 'active' &&
      ((patch.role && patch.role !== 'super_admin') || patch.accountStatus === 'disabled');
    if (losesSuper) {
      const [{ n }] = await db.select({ n: count() }).from(user).where(and(eq(user.role, 'super_admin'), eq(user.accountStatus, 'active')));
      if (Number(n) <= 1) { res.status(409).json({ error: 'There must always be at least one active Super Administrator.' }); return; }
    }
    if (target.id === me.id && patch.accountStatus === 'disabled') { res.status(409).json({ error: 'You cannot disable your own account.' }); return; }

    await db.update(user).set(patch).where(eq(user.id, target.id));
    // Disabling revokes existing sessions immediately
    if (patch.accountStatus === 'disabled') await db.delete(session).where(eq(session.userId, target.id));
    await writeAudit({ req, action: 'admin.updated', category: 'account', entity: 'admin', entityId: target.id, previous: { role: target.role, accountStatus: target.accountStatus }, next: patch });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update administrator', message: String(err) });
  }
}
