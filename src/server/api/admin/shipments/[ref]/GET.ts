import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { couriers, trackingEvents, customers, user } from '@/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { getAdmin } from '@/server/admin-guard';
import { loadShipmentForAdmin, publicTrackingUrl } from '@/server/lib/access';

export default async function handler(req: Request<{ ref: string }>, res: Response) {
  try {
    const admin = getAdmin(req);
    const s = await loadShipmentForAdmin(req, res, req.params.ref);
    if (!s) return;

    const [courier] = s.courierId ? await db.select().from(couriers).where(eq(couriers.id, s.courierId)) : [];
    const [customer] = s.customerId ? await db.select({ id: customers.id, fullName: customers.fullName }).from(customers).where(eq(customers.id, s.customerId)) : [];
    const [assignee] = s.assignedAdminId ? await db.select({ id: user.id, name: user.name, email: user.email }).from(user).where(eq(user.id, s.assignedAdminId)) : [];
    const events = await db.select().from(trackingEvents).where(eq(trackingEvents.shipmentId, s.id)).orderBy(desc(trackingEvents.eventTime), desc(trackingEvents.id));

    // Read-only administrators see operational data but not internal notes or personal contact details
    const restricted = admin.role === 'read_only';
    const shipment: Record<string, unknown> = {
      ...s,
      courierName: courier?.name ?? null,
      courierCode: courier?.code ?? null,
      courierWebsite: courier?.website ?? null,
      courierLogo: courier?.logoUrl ?? null,
      customerName: customer?.fullName ?? null,
      assignedAdminName: assignee?.name ?? assignee?.email ?? null,
      trackingUrl: publicTrackingUrl(req, s),
    };
    if (restricted) {
      for (const k of ['notes', 'senderEmail', 'senderPhone', 'senderAddress', 'recipientEmail', 'recipientPhone', 'recipientAddress', 'recipientUnit']) delete shipment[k];
    }
    res.json({ shipment, events });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch shipment', message: String(err) });
  }
}
