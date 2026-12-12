/**
 * GET /api/admin/notification-rules
 * Returns all notification rules (one per status).
 * Missing rows are returned as defaults (enabled: false).
 */
import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { notificationRules } from '@/server/db/schema';
import { NOTIFIABLE_STATUSES } from '@/server/lib/notification-templates';

export default async function handler(_req: Request, res: Response) {
  try {
    const rows = await db.select().from(notificationRules);
    const byStatus = Object.fromEntries(rows.map((r) => [r.status, r]));

    // Return a complete list for every notifiable status, filling defaults for missing rows
    const rules = NOTIFIABLE_STATUSES.map((s) => {
      const row = byStatus[s.value];
      return {
        status: s.value,
        label: s.label,
        enabled: row?.enabled ?? false,
        customSubject: row?.customSubject ?? '',
        customBodyNote: row?.customBodyNote ?? '',
        recipientMode: row?.recipientMode ?? 'recipient',
      };
    });

    res.json({ rules });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notification rules', message: String(err) });
  }
}
