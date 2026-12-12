import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, couriers, customers } from '@/server/db/schema';
import { desc, asc, eq, like, or, and, count, gte, lte, sql } from 'drizzle-orm';
import type { SQL, AnyColumn } from 'drizzle-orm';
import { getAdmin } from '@/server/admin-guard';
import { can } from '@/lib/permissions';
import { DASHBOARD_GROUPS } from '@/lib/shipment-status';
import { writeAudit } from '@/server/lib/audit';

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Neutralise spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export default async function handler(req: Request, res: Response) {
  try {
    const admin = getAdmin(req);
    const q = req.query as Record<string, string | undefined>;
    const isCsv = q.format === 'csv';
    if (isCsv && !can(admin.role, 'reports.view')) {
      res.status(403).json({ error: 'Your role does not have permission to export data.' });
      return;
    }

    const page = Math.max(1, parseInt(q.page ?? '1', 10) || 1);
    const limit = isCsv ? 5000 : Math.min(100, Math.max(1, parseInt(q.limit ?? '20', 10) || 20));
    const offset = (page - 1) * limit;
    const search = (q.search ?? '').trim();
    const status = (q.status ?? '').trim();
    const sortBy = q.sortBy ?? 'createdAt';
    const sortDir = q.sortDir === 'asc' ? 'asc' : 'desc';

    const allowedSort: Record<string, AnyColumn> = {
      createdAt: shipments.createdAt,
      updatedAt: shipments.updatedAt,
      transvRef: shipments.transvRef,
      status: shipments.status,
      senderCountry: shipments.senderCountry,
      recipientCountry: shipments.recipientCountry,
      estimatedDelivery: shipments.estimatedDelivery,
    };
    const sortCol = allowedSort[sortBy] ?? shipments.createdAt;

    const conditions: SQL[] = [];
    // Archived shipments are hidden unless requested
    conditions.push(eq(shipments.isArchived, q.archived === '1' ? 1 : 0));
    if (admin.role === 'tracking_operator') conditions.push(eq(shipments.assignedAdminId, admin.id));
    if (search) {
      const like_ = `%${search}%`;
      conditions.push(or(
        like(shipments.transvRef, like_), like(shipments.courierTrackingNumber, like_),
        like(shipments.senderName, like_), like(shipments.recipientName, like_),
        like(shipments.senderCity, like_), like(shipments.recipientCity, like_),
        like(shipments.internalReference, like_), like(couriers.name, like_), like(customers.fullName, like_),
      ) as SQL);
    }
    if (status) {
      const group = (DASHBOARD_GROUPS as Record<string, readonly string[]>)[status];
      conditions.push(group
        ? sql`${shipments.status} IN (${sql.join(group.map((g) => sql`${g}`), sql`, `)})`
        : eq(shipments.status, status));
    }
    if (q.courierId && /^\d+$/.test(q.courierId)) conditions.push(eq(shipments.courierId, Number(q.courierId)));
    if (q.createdFrom && !Number.isNaN(Date.parse(q.createdFrom))) conditions.push(gte(shipments.createdAt, new Date(q.createdFrom + 'T00:00:00')));
    if (q.createdTo && !Number.isNaN(Date.parse(q.createdTo))) conditions.push(lte(shipments.createdAt, new Date(q.createdTo + 'T23:59:59')));
    if (q.etaFrom) conditions.push(gte(shipments.estimatedDelivery, q.etaFrom));
    if (q.etaTo) conditions.push(lte(shipments.estimatedDelivery, q.etaTo));

    const where = and(...conditions);

    const [rows, countRows] = await Promise.all([
      db.select({
        id: shipments.id,
        transvRef: shipments.transvRef,
        courierTrackingNumber: shipments.courierTrackingNumber,
        status: shipments.status,
        recipientName: shipments.recipientName,
        senderCity: shipments.senderCity,
        senderCountry: shipments.senderCountry,
        recipientCity: shipments.recipientCity,
        recipientCountry: shipments.recipientCountry,
        serviceType: shipments.serviceType,
        estimatedDelivery: shipments.estimatedDelivery,
        publicTrackingEnabled: shipments.publicTrackingEnabled,
        isArchived: shipments.isArchived,
        createdAt: shipments.createdAt,
        updatedAt: shipments.updatedAt,
        courierName: couriers.name,
        courierCode: couriers.code,
        customerName: customers.fullName,
      })
        .from(shipments)
        .leftJoin(couriers, eq(shipments.courierId, couriers.id))
        .leftJoin(customers, eq(shipments.customerId, customers.id))
        .where(where)
        .orderBy(sortDir === 'asc' ? asc(sortCol) : desc(sortCol))
        .limit(limit)
        .offset(offset),
      db.select({ value: count() }).from(shipments)
        .leftJoin(couriers, eq(shipments.courierId, couriers.id))
        .leftJoin(customers, eq(shipments.customerId, customers.id))
        .where(where),
    ]);

    if (isCsv) {
      const head = ['TRANSVORA Reference', 'Courier Tracking Number', 'Courier', 'Status', 'Origin', 'Destination', 'Estimated Delivery', 'Created', 'Last Updated'];
      const lines = [head.join(',')];
      for (const r of rows) {
        lines.push([
          r.transvRef, r.courierTrackingNumber, r.courierName, r.status,
          [r.senderCity, r.senderCountry].filter(Boolean).join(', '),
          [r.recipientCity, r.recipientCountry].filter(Boolean).join(', '),
          r.estimatedDelivery, r.createdAt?.toISOString(), r.updatedAt?.toISOString(),
        ].map(esc).join(','));
      }
      await writeAudit({ req, action: 'shipments.exported', category: 'shipment', entity: 'shipment', detail: `${rows.length} rows` });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="transvora-shipments.csv"');
      res.send(lines.join('\n'));
      return;
    }

    const total = countRows[0]?.value ?? 0;
    res.json({ shipments: rows, total, page, limit, pages: Math.ceil(Number(total) / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch shipments', message: String(err) });
  }
}
