import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { shipments } from '@/server/db/schema';
import { getAdmin } from '@/server/admin-guard';

/**
 * Loads a shipment by its TRANSVORA reference and enforces assignment scoping:
 * Tracking Operators may only open shipments assigned to them. Sends 404/403 and returns null on failure.
 */
export async function loadShipmentForAdmin(req: Request, res: Response, ref: string) {
  const admin = getAdmin(req);
  const [shipment] = await db.select().from(shipments).where(eq(shipments.transvRef, ref));
  if (!shipment) {
    res.status(404).json({ error: 'Shipment not found' });
    return null;
  }
  if (admin.role === 'tracking_operator' && shipment.assignedAdminId !== admin.id) {
    // Same message as "not found" so unassigned shipments are not disclosed
    res.status(404).json({ error: 'Shipment not found' });
    return null;
  }
  return shipment;
}

export function publicTrackingUrl(req: Request, shipment: { transvRef: string; shareSlug: string | null }): string {
  const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
  const host = (req.headers['x-forwarded-host'] as string | undefined) ?? req.get('host');
  return `${proto}://${host}/track/${shipment.shareSlug ?? shipment.transvRef}`;
}
