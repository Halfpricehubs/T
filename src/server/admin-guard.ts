import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { getAuth } from '@/lib/auth/auth';
import { db } from '@/server/db/client';
import { user } from '@/server/db/schema';
import { can, normaliseRole, type AdminRole, type Permission } from '@/lib/permissions';

export interface AdminContext {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}
export type AdminRequest = Request & { admin?: AdminContext };

/**
 * Protects /api/admin/* routes. Requires a valid session AND an active administrator account
 * (isAdmin = true, accountStatus = 'active'). The role is re-read from the database on every request
 * so role changes and account disabling take effect immediately. Sets req.admin.
 */
export async function adminGuard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({ headers: req.headers as unknown as Headers });
    if (!session?.user?.id) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const [row] = await db.select().from(user).where(eq(user.id, session.user.id));
    if (!row || !row.isAdmin) {
      res.status(403).json({ error: 'Forbidden: administrator access required.' });
      return;
    }
    if (row.accountStatus !== 'active') {
      res.status(403).json({ error: 'This administrator account has been disabled.' });
      return;
    }
    (req as AdminRequest).admin = {
      id: row.id,
      email: row.email,
      name: row.name ?? row.email,
      role: normaliseRole(row.role),
    };
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
}

/** Server-side permission check. Use after adminGuard: app.post(path, adminGuard, requirePermission('x'), handler) */
export function requirePermission(permission: Permission) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const admin = (req as AdminRequest).admin;
    if (!admin || !can(admin.role, permission)) {
      res.status(403).json({ error: 'Your role does not have permission to do this.' });
      return;
    }
    next();
  };
}

export const getAdmin = (req: Request): AdminContext => (req as AdminRequest).admin as AdminContext;
