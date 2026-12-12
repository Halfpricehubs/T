import type { Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import { db } from '@/server/db/client';
import { shipments } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { writeAudit } from '@/server/lib/audit';
import { loadShipmentForAdmin, publicTrackingUrl } from '@/server/lib/access';

/** Issues a new secret shareable link slug. The previous slug stops working; the TRANSVORA reference itself still works for search. */
export default async function handler(req: Request<{ ref: string }>, res: Response) {
  try {
    const s = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!s) return;
    const slug = 'S' + randomBytes(9).toString('base64url').replace(/[^A-Za-z0-9]/g, '').slice(0, 12).toUpperCase();
    await db.update(shipments).set({ shareSlug: slug }).where(eq(shipments.id, s.id));
    await writeAudit({ req, action: 'shipment.link_regenerated', category: 'security', entity: 'shipment', entityId: s.transvRef });
    res.json({ ok: true, trackingUrl: publicTrackingUrl(req, { transvRef: s.transvRef, shareSlug: slug }) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to regenerate link', message: String(err) });
  }
}
