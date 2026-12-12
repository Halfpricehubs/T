/**
 * Security middleware: rate limiting, security headers, and CSRF (origin) protection.
 * In-memory limiter: fine for a single instance. For multiple instances use a shared store (e.g. Redis).
 */
import type { Request, Response, NextFunction } from 'express';

interface Bucket { count: number; resetAt: number }

export function rateLimit(opts: { windowMs: number; max: number; name: string; message?: string }) {
  const buckets = new Map<string, Bucket>();
  // Periodic cleanup so the map cannot grow without bound
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }, Math.max(30_000, opts.windowMs));
  (timer as unknown as { unref?: () => void }).unref?.();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${opts.name}:${req.ip ?? req.socket.remoteAddress ?? 'unknown'}`;
    const now = Date.now();
    let b = buckets.get(key);
    if (!b || b.resetAt <= now) {
      b = { count: 0, resetAt: now + opts.windowMs };
      buckets.set(key, b);
    }
    b.count += 1;
    if (b.count > opts.max) {
      res.setHeader('Retry-After', String(Math.ceil((b.resetAt - now) / 1000)));
      res.status(429).json({ error: opts.message ?? 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    next();
  };
}

/** Rate limit only the credential-sensitive BetterAuth endpoints (sign-in, password reset) */
export function authRateLimit() {
  const limiter = rateLimit({ name: 'auth', windowMs: 15 * 60_000, max: 10, message: 'Too many attempts. Please wait 15 minutes and try again.' });
  return (req: Request, res: Response, next: NextFunction): void => {
    const p = req.path;
    if (req.method === 'POST' && (p.includes('sign-in') || p.includes('forget-password') || p.includes('request-password-reset') || p.includes('reset-password'))) {
      limiter(req, res, next);
      return;
    }
    next();
  };
}

export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (process.env.NODE_ENV === 'production' && req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  // Never let browsers/proxies cache API responses (tracking data and admin data change)
  if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
  next();
}

function isTrustedOrigin(origin: string, host: string | undefined): boolean {
  try {
    const u = new URL(origin);
    if (host && u.host === host) return true;
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
    // Same trust rule BetterAuth uses (builder preview / hosted domains)
    return u.hostname.endsWith('.airoapp.ai') || u.hostname.endsWith('.test-airoapp.ai');
  } catch {
    return false;
  }
}

/**
 * CSRF defence for cookie-authenticated admin API calls. State-changing requests must
 * (a) carry a JSON content type (cannot be sent by a plain cross-site HTML form) and
 * (b) if an Origin/Referer header is present, come from the same site.
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) { next(); return; }
  const origin = (req.headers.origin as string | undefined) ?? undefined;
  const host = (req.headers['x-forwarded-host'] as string | undefined) ?? req.headers.host;
  if (origin && !isTrustedOrigin(origin, host)) {
    res.status(403).json({ error: 'Cross-site request blocked.' });
    return;
  }
  if (!origin) {
    const referer = req.headers.referer as string | undefined;
    if (referer && !isTrustedOrigin(referer, host)) {
      res.status(403).json({ error: 'Cross-site request blocked.' });
      return;
    }
  }
  const hasBody = req.headers['content-length'] && req.headers['content-length'] !== '0';
  if (hasBody && !String(req.headers['content-type'] ?? '').includes('application/json')) {
    res.status(415).json({ error: 'Content-Type must be application/json.' });
    return;
  }
  next();
}
