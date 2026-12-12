/**
 * Append-only audit trail (spec Part 16). Call after any successful admin mutation.
 * Rows are only ever inserted by this module; there is no update/delete API, and the
 * migration adds database triggers that reject UPDATE/DELETE on audit_logs.
 */
import type { Request } from 'express';
import { db } from '@/server/db/client';
import { auditLogs } from '@/server/db/schema';
import type { AdminRequest } from '@/server/admin-guard';

export type AuditCategory =
  | 'shipment' | 'event' | 'status' | 'courier' | 'customer'
  | 'account' | 'settings' | 'notification' | 'security' | 'deletion';

export interface AuditParams {
  req: Request;
  action: string;
  category?: AuditCategory;
  entity?: string;
  entityId?: string | number;
  detail?: string;
  previous?: unknown;
  next?: unknown;
}

const ser = (v: unknown): string | null => {
  if (v === undefined || v === null) return null;
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return s.length > 60_000 ? s.slice(0, 60_000) + '…' : s;
};

/** Returns { field: {from,to} } for fields that actually changed, or null when nothing changed. */
export function diffFields<T extends Record<string, unknown>>(before: T, after: Partial<T>): { previous: Record<string, unknown>; next: Record<string, unknown> } | null {
  const previous: Record<string, unknown> = {};
  const next: Record<string, unknown> = {};
  for (const k of Object.keys(after)) {
    const a = after[k];
    if (a === undefined) continue;
    const b = before[k];
    if (String(a ?? '') !== String(b ?? '')) { previous[k] = b ?? null; next[k] = a ?? null; }
  }
  return Object.keys(next).length ? { previous, next } : null;
}

export async function writeAudit({ req, action, category, entity, entityId, detail, previous, next }: AuditParams) {
  try {
    const admin = (req as AdminRequest).admin;
    await db.insert(auditLogs).values({
      adminId: admin?.id ?? null,
      adminEmail: admin?.email ?? null,
      action,
      category: category ?? null,
      entity: entity ?? null,
      entityId: entityId != null ? String(entityId) : null,
      previousValue: ser(previous),
      newValue: ser(next),
      detail: detail ?? null,
      ipAddress: req.ip ?? req.socket.remoteAddress ?? null,
      userAgent: ((req.headers['user-agent'] ?? null) as string | null)?.slice(0, 500) ?? null,
    });
  } catch {
    // Audit failures must never break the main request
  }
}
