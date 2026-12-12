import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, customStatuses } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { SELECTABLE_STATUSES } from '@/lib/shipment-status';
import { writeAudit } from '@/server/lib/audit';
import { triggerAutoNotification } from '@/server/lib/auto-notify';
import { loadShipmentForAdmin } from '@/server/lib/access';

/** Changes only the current status. Does NOT create a tracking event (the administrator saves events explicitly). */
export default async function handler(req: Request<{ ref: string }>, res: Response) {
  try {
    const s = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!s) return;
    const status = String((req.body as { status?: string })?.status ?? '');
    const custom = await db.select({ key: customStatuses.key }).from(customStatuses).where(eq(customStatuses.isActive, 1));
    if (![...SELECTABLE_STATUSES, ...custom.map((c) => c.key)].includes(status)) {
      res.status(400).json({ error: 'Unknown shipment status.' });
      return;
    }
    if (status === s.status) { res.json({ ok: true, unchanged: true }); return; }
    const patch: Partial<typeof shipments.$inferInsert> = { status };
    if (status === 'delivered' && !s.actualDeliveryDate) patch.actualDeliveryDate = new Date().toISOString().slice(0, 10);
    await db.update(shipments).set(patch).where(eq(shipments.id, s.id));
    await writeAudit({ req, action: 'shipment.status_changed', category: 'status', entity: 'shipment', entityId: s.transvRef, previous: { status: s.status }, next: { status } });
    const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
    void triggerAutoNotification({ shipmentId: s.id, transvRef: s.transvRef, newStatus: status, baseUrl: `${proto}://${req.get('host')}` });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status', message: String(err) });
  }
}
