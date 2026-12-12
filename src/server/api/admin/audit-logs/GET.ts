/**
 * GET /api/admin/audit-logs
 * Returns paginated audit log entries. Read-only — no POST/PUT/DELETE.
 * Query params: page, pageSize, action, entity, adminEmail, dateFrom, dateTo
 */
import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { auditLogs } from '@/server/db/schema';
import { and, gte, lte, like, eq, desc, count } from 'drizzle-orm';

export default async function handler(req: Request, res: Response) {
  try {
    const {
      page = '1',
      pageSize = '50',
      action,
      entity,
      adminEmail,
      category,
      entityId,
      dateFrom,
      dateTo,
    } = req.query as Record<string, string>;

    const pg = Math.max(1, parseInt(page, 10));
    const ps = Math.min(100, Math.max(1, parseInt(pageSize, 10)));
    const offset = (pg - 1) * ps;

    const conditions = [];
    if (action) conditions.push(like(auditLogs.action, `%${action}%`));
    if (entity) conditions.push(eq(auditLogs.entity, entity));
    if (category) conditions.push(eq(auditLogs.category, category));
    if (entityId) conditions.push(like(auditLogs.entityId, `%${entityId}%`));
    if (adminEmail) conditions.push(like(auditLogs.adminEmail, `%${adminEmail}%`));
    if (dateFrom) {
      const d = new Date(dateFrom);
      d.setUTCHours(0, 0, 0, 0);
      conditions.push(gte(auditLogs.createdAt, d));
    }
    if (dateTo) {
      const d = new Date(dateTo);
      d.setUTCHours(23, 59, 59, 999);
      conditions.push(lte(auditLogs.createdAt, d));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totalRow] = await Promise.all([
      db
        .select()
        .from(auditLogs)
        .where(where)
        .orderBy(desc(auditLogs.createdAt))
        .limit(ps)
        .offset(offset),
      db.select({ total: count() }).from(auditLogs).where(where),
    ]);

    const total = totalRow[0]?.total ?? 0;

    res.json({
      logs: rows,
      pagination: { page: pg, pageSize: ps, total, totalPages: Math.ceil(total / ps) },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch audit logs', message: String(err) });
  }
}
