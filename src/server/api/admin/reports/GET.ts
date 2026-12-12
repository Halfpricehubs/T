/**
 * GET /api/admin/reports
 * Returns aggregated shipment statistics for the reports dashboard.
 * Query params:
 *   dateFrom  — ISO date string (inclusive), e.g. 2026-01-01
 *   dateTo    — ISO date string (inclusive), e.g. 2026-12-31
 *   format    — "json" (default) | "csv"
 */
import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, couriers } from '@/server/db/schema';
import { and, gte, lte, sql, count, eq } from 'drizzle-orm';
import { DASHBOARD_GROUPS } from '@/lib/shipment-status';
import { writeAudit } from '@/server/lib/audit';

function parseDate(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const d = new Date(value);
  return isNaN(d.getTime()) ? fallback : d;
}

function toStartOfDay(d: Date): Date {
  const out = new Date(d);
  out.setUTCHours(0, 0, 0, 0);
  return out;
}

function toEndOfDay(d: Date): Date {
  const out = new Date(d);
  out.setUTCHours(23, 59, 59, 999);
  return out;
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const raw = String(v ?? '');
    const s = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  return [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
}

export default async function handler(req: Request, res: Response) {
  try {
    const { dateFrom, dateTo, format = 'json' } = req.query as Record<string, string>;

    const now = new Date();
    const defaultFrom = new Date(now.getFullYear(), 0, 1); // Jan 1 this year
    const from = toStartOfDay(parseDate(dateFrom, defaultFrom));
    const to = toEndOfDay(parseDate(dateTo, now));

    // Reports cover real shipments only: drafts and archived records are excluded
    const dateFilter = and(
      gte(shipments.createdAt, from),
      lte(shipments.createdAt, to),
      sql`${shipments.status} <> 'draft'`,
      eq(shipments.isArchived, 0),
    );

    // ── Run all aggregations in parallel ────────────────────────────────────
    const [
      totalRow,
      byStatus,
      byCourier,
      byOriginCountry,
      byDestCountry,
      byServiceType,
      byDay,
      deliveredByDay,
    ] = await Promise.all([
      // Total count
      db.select({ total: count() }).from(shipments).where(dateFilter),

      // By status
      db
        .select({ status: shipments.status, total: count() })
        .from(shipments)
        .where(dateFilter)
        .groupBy(shipments.status)
        .orderBy(sql`count(*) desc`),

      // By courier (join name)
      db
        .select({
          courierId: shipments.courierId,
          courierName: couriers.name,
          courierCode: couriers.code,
          total: count(),
        })
        .from(shipments)
        .leftJoin(couriers, eq(shipments.courierId, couriers.id))
        .where(dateFilter)
        .groupBy(shipments.courierId, couriers.name, couriers.code)
        .orderBy(sql`count(*) desc`),

      // By origin country
      db
        .select({ country: shipments.senderCountry, total: count() })
        .from(shipments)
        .where(dateFilter)
        .groupBy(shipments.senderCountry)
        .orderBy(sql`count(*) desc`),

      // By destination country
      db
        .select({ country: shipments.recipientCountry, total: count() })
        .from(shipments)
        .where(dateFilter)
        .groupBy(shipments.recipientCountry)
        .orderBy(sql`count(*) desc`),

      // By service type
      db
        .select({ serviceType: shipments.serviceType, total: count() })
        .from(shipments)
        .where(dateFilter)
        .groupBy(shipments.serviceType)
        .orderBy(sql`count(*) desc`),

      // Daily trend — group by date string
      db
        .select({
          day: sql<string>`DATE(${shipments.createdAt})`.as('day'),
          total: count(),
        })
        .from(shipments)
        .where(dateFilter)
        .groupBy(sql`DATE(${shipments.createdAt})`)
        .orderBy(sql`DATE(${shipments.createdAt}) asc`),

      // Delivery completion trend: shipments delivered per day (by actual delivery date, falling back to last update)
      db
        .select({
          day: sql<string>`COALESCE(${shipments.actualDeliveryDate}, DATE(${shipments.updatedAt}))`.as('day'),
          total: count(),
        })
        .from(shipments)
        .where(and(dateFilter, eq(shipments.status, 'delivered')))
        .groupBy(sql`COALESCE(${shipments.actualDeliveryDate}, DATE(${shipments.updatedAt}))`)
        .orderBy(sql`COALESCE(${shipments.actualDeliveryDate}, DATE(${shipments.updatedAt})) asc`),
    ]);

    const sumGroup = (keys: readonly string[]) => byStatus.filter((r) => keys.includes(r.status)).reduce((n, r) => n + Number(r.total), 0);

    const totalShipments = totalRow[0]?.total ?? 0;

    // Delivery rate = delivered / total
    const deliveredCount = byStatus.find((r) => r.status === 'delivered')?.total ?? 0;
    const deliveryRate = totalShipments > 0
      ? Math.round((deliveredCount / totalShipments) * 100)
      : 0;

    if (format === 'csv') {
      // Build a flat CSV of all shipments in range with key fields
      const rows = await db
        .select({
          transvRef: shipments.transvRef,
          status: shipments.status,
          serviceType: shipments.serviceType,
          courierName: couriers.name,
          senderCountry: shipments.senderCountry,
          senderCity: shipments.senderCity,
          recipientCountry: shipments.recipientCountry,
          recipientCity: shipments.recipientCity,
          estimatedDelivery: shipments.estimatedDelivery,
          createdAt: shipments.createdAt,
          updatedAt: shipments.updatedAt,
        })
        .from(shipments)
        .leftJoin(couriers, eq(shipments.courierId, couriers.id))
        .where(dateFilter)
        .orderBy(shipments.createdAt);

      const csvRows = rows.map((r) => ({
        'Reference': r.transvRef,
        'Status': r.status,
        'Service Type': r.serviceType ?? '',
        'Courier': r.courierName ?? '',
        'Origin Country': r.senderCountry ?? '',
        'Origin City': r.senderCity ?? '',
        'Destination Country': r.recipientCountry ?? '',
        'Destination City': r.recipientCity ?? '',
        'Est. Delivery': r.estimatedDelivery ?? '',
        'Created At': r.createdAt ? new Date(r.createdAt).toISOString() : '',
        'Updated At': r.updatedAt ? new Date(r.updatedAt).toISOString() : '',
      }));

      const filename = `transvora-shipments-${dateFrom ?? 'all'}-to-${dateTo ?? 'today'}.csv`;
      // Private customer data (names, contacts) is intentionally excluded from exports
      await writeAudit({ req, action: 'report.exported', category: 'shipment', entity: 'report', detail: `${rows.length} rows` });
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(toCsv(csvRows));
      return;
    }

    res.json({
      meta: {
        dateFrom: from.toISOString(),
        dateTo: to.toISOString(),
        generatedAt: new Date().toISOString(),
      },
      summary: {
        totalShipments,
        deliveredCount,
        deliveryRate,
        inTransitCount: sumGroup(DASHBOARD_GROUPS.inTransit),
        exceptionCount: sumGroup(DASHBOARD_GROUPS.exception),
        delayedCount: sumGroup(DASHBOARD_GROUPS.delayed),
      },
      byStatus,
      byCourier,
      byOriginCountry: byOriginCountry.filter((r) => r.country),
      byDestCountry: byDestCountry.filter((r) => r.country),
      byServiceType: byServiceType.filter((r) => r.serviceType),
      trend: byDay,
      deliveryTrend: deliveredByDay,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate report', message: String(err) });
  }
}
