import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, auditLogs, couriers } from '@/server/db/schema';
import { desc, eq, and, count, inArray, type SQL } from 'drizzle-orm';
import { getAdmin } from '@/server/admin-guard';
import { can } from '@/lib/permissions';
import { DASHBOARD_GROUPS } from '@/lib/shipment-status';

/** All figures are calculated from the database on every request: nothing is hardcoded. */
export default async function handler(req: Request, res: Response) {
  try {
    const admin = getAdmin(req);
    // Archived shipments are excluded; Tracking Operators only see their assigned shipments
    const base: SQL[] = [eq(shipments.isArchived, 0)];
    if (admin.role === 'tracking_operator') base.push(eq(shipments.assignedAdminId, admin.id));

    const rows = await db.select({ status: shipments.status, n: count() }).from(shipments).where(and(...base)).groupBy(shipments.status);
    const total = rows.reduce((a, r) => a + Number(r.n), 0);
    const sum = (keys: readonly string[]) => rows.filter((r) => keys.includes(r.status)).reduce((a, r) => a + Number(r.n), 0);

    const cols = {
      id: shipments.id, transvRef: shipments.transvRef, status: shipments.status,
      senderCity: shipments.senderCity, senderCountry: shipments.senderCountry,
      recipientCity: shipments.recipientCity, recipientCountry: shipments.recipientCountry,
      createdAt: shipments.createdAt, updatedAt: shipments.updatedAt, courierName: couriers.name,
    };
    const list = (extra?: SQL, order: SQL = desc(shipments.createdAt)) =>
      db.select(cols).from(shipments).leftJoin(couriers, eq(shipments.courierId, couriers.id))
        .where(extra ? and(...base, extra) : and(...base)).orderBy(order).limit(6);

    const [created, updated, delivered, exceptions, activity] = await Promise.all([
      list(),
      list(undefined, desc(shipments.updatedAt)),
      list(eq(shipments.status, 'delivered'), desc(shipments.updatedAt)),
      list(inArray(shipments.status, [...DASHBOARD_GROUPS.exception, ...DASHBOARD_GROUPS.delayed]), desc(shipments.updatedAt)),
      can(admin.role, 'audit.view')
        ? db.select({ id: auditLogs.id, action: auditLogs.action, adminEmail: auditLogs.adminEmail, entityId: auditLogs.entityId, createdAt: auditLogs.createdAt })
            .from(auditLogs).orderBy(desc(auditLogs.id)).limit(8)
        : Promise.resolve([]),
    ]);

    res.json({
      total,
      draft: sum(DASHBOARD_GROUPS.draft),
      registered: sum(DASHBOARD_GROUPS.registered),
      inTransit: sum(DASHBOARD_GROUPS.inTransit),
      outForDelivery: sum(DASHBOARD_GROUPS.outForDelivery),
      delivered: sum(DASHBOARD_GROUPS.delivered),
      delayed: sum(DASHBOARD_GROUPS.delayed),
      exception: sum(DASHBOARD_GROUPS.exception),
      cancelled: sum(DASHBOARD_GROUPS.cancelled),
      recentCreated: created,
      recentUpdated: updated,
      recentDelivered: delivered,
      recentExceptions: exceptions,
      recentActivity: activity,
      // Back-compat for older UI code
      recentShipments: created,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load dashboard stats', message: String(err) });
  }
}
