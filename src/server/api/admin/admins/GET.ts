import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { user } from '@/server/db/schema';
import { eq, asc } from 'drizzle-orm';
import { getAdmin } from '@/server/admin-guard';
import { can } from '@/lib/permissions';

/** Super Administrators get the full list; others (e.g. managers assigning shipments) get a minimal list of active admins. */
export default async function handler(req: Request, res: Response) {
  try {
    const admin = getAdmin(req);
    const rows = await db.select().from(user).where(eq(user.isAdmin, true)).orderBy(asc(user.name));
    if (can(admin.role, 'admins.manage')) {
      res.json({ admins: rows.map((r) => ({ id: r.id, name: r.name, email: r.email, role: r.role, accountStatus: r.accountStatus, lastLogin: r.lastLogin, createdAt: r.createdAt })) });
    } else {
      res.json({ admins: rows.filter((r) => r.accountStatus === 'active').map((r) => ({ id: r.id, name: r.name, role: r.role })) });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch administrators', message: String(err) });
  }
}
