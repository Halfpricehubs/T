import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { couriers, customers, shipments, trackingEvents, customStatuses, siteSettings, notificationRules, notificationLogs } from '@/server/db/schema';
import { writeAudit } from '@/server/lib/audit';

/**
 * Super Administrator data backup: a JSON export of all business data.
 * Login credentials, sessions and password hashes are NEVER included.
 * (For disaster recovery also schedule regular database-level backups with your hosting provider.)
 */
export default async function handler(req: Request, res: Response) {
  try {
    const [c, cu, s, e, cs, st, nr, nl] = await Promise.all([
      db.select().from(couriers), db.select().from(customers), db.select().from(shipments), db.select().from(trackingEvents),
      db.select().from(customStatuses), db.select().from(siteSettings), db.select().from(notificationRules), db.select().from(notificationLogs),
    ]);
    await writeAudit({ req, action: 'backup.exported', category: 'security', entity: 'backup', detail: `${s.length} shipments, ${e.length} events` });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="transvora-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.send(JSON.stringify({ exportedAt: new Date().toISOString(), version: 1, couriers: c, customers: cu, shipments: s, trackingEvents: e, customStatuses: cs, siteSettings: st, notificationRules: nr, notificationLogs: nl }, null, 2));
  } catch (err) {
    res.status(500).json({ error: 'Backup failed', message: String(err) });
  }
}
