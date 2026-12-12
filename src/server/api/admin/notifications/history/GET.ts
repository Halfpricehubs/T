/**
 * GET /api/admin/notifications/history
 * Returns paginated notification send history.
 * Query: ?shipmentRef=&page=&limit=
 */
import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { notificationLogs, shipments } from '@/server/db/schema';
import { eq, desc, count } from 'drizzle-orm';

export default async function handler(req: Request, res: Response) {
  try {
    const { shipmentRef, page = '1', limit = '30' } = req.query as Record<string, string>;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));
    const offset = (pageNum - 1) * pageSize;

    // If filtering by shipment ref, resolve to ID first
    let shipmentId: number | undefined;
    if (shipmentRef) {
      const [s] = await db
        .select({ id: shipments.id })
        .from(shipments)
        .where(eq(shipments.transvRef, shipmentRef));
      if (!s) {
        res.json({ logs: [], pagination: { page: pageNum, pageSize, total: 0, totalPages: 0 } });
        return;
      }
      shipmentId = s.id;
    }

    const where = shipmentId !== undefined ? eq(notificationLogs.shipmentId, shipmentId) : undefined;

    const [rows, [{ total }]] = await Promise.all([
      db
        .select({
          id: notificationLogs.id,
          shipmentId: notificationLogs.shipmentId,
          triggerStatus: notificationLogs.triggerStatus,
          recipientEmail: notificationLogs.recipientEmail,
          recipientName: notificationLogs.recipientName,
          status: notificationLogs.status,
          failureReason: notificationLogs.failureReason,
          messageId: notificationLogs.messageId,
          sentAt: notificationLogs.sentAt,
          transvRef: shipments.transvRef,
        })
        .from(notificationLogs)
        .leftJoin(shipments, eq(notificationLogs.shipmentId, shipments.id))
        .where(where)
        .orderBy(desc(notificationLogs.sentAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ total: count() }).from(notificationLogs).where(where),
    ]);

    res.json({
      logs: rows,
      pagination: { page: pageNum, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notification history', message: String(err) });
  }
}
