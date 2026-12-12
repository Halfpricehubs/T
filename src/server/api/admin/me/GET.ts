import type { Request, Response } from 'express';
import { getAdmin } from '@/server/admin-guard';
import { ROLE_PERMISSIONS, ROLE_LABELS } from '@/lib/permissions';

/** Returns the signed-in administrator's role and permissions so the UI can hide actions the server would refuse. */
export default function handler(req: Request, res: Response) {
  const a = getAdmin(req);
  res.json({ id: a.id, name: a.name, email: a.email, role: a.role, roleLabel: ROLE_LABELS[a.role], permissions: ROLE_PERMISSIONS[a.role] });
}
