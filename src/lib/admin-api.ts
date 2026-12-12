import { useEffect, useState } from 'react';
import { can, type AdminRole, type Permission } from '@/lib/permissions';

export interface AdminMe {
  id: string; name: string; email: string; role: AdminRole; roleLabel: string; permissions: Permission[];
}

/** JSON fetch helper for admin endpoints. Throws Error(message) with the server's friendly message. */
export async function apiJson<T = Record<string, unknown>>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(rest.headers ?? {}) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    credentials: 'same-origin',
  });
  let data: unknown = {};
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) {
    const d = data as { error?: string; needsConfirmation?: string };
    const err = new Error(d.error ?? `Request failed (${res.status})`) as Error & { status: number; needsConfirmation?: string };
    err.status = res.status;
    err.needsConfirmation = d.needsConfirmation;
    throw err;
  }
  return data as T;
}

let cached: AdminMe | null = null;

/** Current administrator's role/permissions. UI uses this to hide actions; the server still enforces everything. */
export function useAdminMe() {
  const [me, setMe] = useState<AdminMe | null>(cached);
  const [loading, setLoading] = useState(!cached);
  useEffect(() => {
    let live = true;
    apiJson<AdminMe>('/api/admin/me')
      .then((d) => { cached = d; if (live) setMe(d); })
      .catch(() => { cached = null; if (live) setMe(null); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);
  return { me, loading, can: (p: Permission) => (me ? can(me.role, p) : false) };
}

export function clearAdminMeCache() { cached = null; }

export function copyText(text: string): Promise<boolean> {
  return navigator.clipboard.writeText(text).then(() => true).catch(() => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
    } catch { return false; }
  });
}
