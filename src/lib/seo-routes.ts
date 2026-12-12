/**
 * Auto-synced registry of publicly-crawlable routes. Consumed by the
 * /sitemap.xml handler in src/server/entry.ts.
 *
 * DO NOT add or remove paths by hand. Static paths are mirrored here from
 * src/routes.tsx automatically whenever that file is edited (any manual
 * path edit would be overwritten on the next routes.tsx change). For sync
 * to pick up a route, its `path` must be a literal string starting with "/";
 * template literals and identifier refs are skipped, and dynamic-param routes
 * like "/products/:id" are excluded. The legal pages "/privacy" and "/terms"
 * are never listed here.
 *
 * The only fields safe to hand-edit are the per-entry metadata below, after a
 * sync:
 * - `priority` (0.0–1.0): Home = 1.0, main sections = 0.8, deep pages = 0.5.
 * - `changefreq` and `lastmod`.
 */

export interface SeoRoute {
  path: string;
  changefreq?:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
  priority?: number;
  lastmod?: string;
}

export const seoRoutes: SeoRoute[] = [
  { path: "/", changefreq: "weekly", priority: 1.0 },
  { path: "/track", changefreq: "monthly", priority: 0.8 },
  { path: "/services", changefreq: "monthly", priority: 0.8 },
  { path: "/how-it-works", changefreq: "monthly", priority: 0.8 },
  { path: "/about", changefreq: "monthly", priority: 0.8 },
  { path: "/contact", changefreq: "monthly", priority: 0.8 },
  { path: "/faq", changefreq: "monthly", priority: 0.8 },
  { path: "/admin/setup", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/login", changefreq: "monthly", priority: 0.5 },
  { path: "/admin", changefreq: "monthly", priority: 0.8 },
  { path: "/admin/reports", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/audit-logs", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/settings", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/notifications", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/customers", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/customers/new", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/couriers", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/couriers/new", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/shipments", changefreq: "monthly", priority: 0.5 },
  { path: "/admin/shipments/new", changefreq: "monthly", priority: 0.5 },
];
