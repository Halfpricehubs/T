/**
 * PUT /api/admin/settings
 * Upserts one or more site settings.
 * Body: { settings: Record<string, string> }
 */
import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { siteSettings } from '@/server/db/schema';
import { writeAudit } from '@/server/lib/audit';

const ALLOWED_KEYS = new Set([
  'company_name',
  'company_tagline',
  'support_email',
  'support_phone',
  'website_url',
  'tracking_prefix',
  'default_timezone',
  'date_format',
  'time_format',
  'currency',
  'logo_url',
  'favicon_url',
  'primary_color',
  'footer_text',
  'secondary_color',
  'font_family',
  'business_address',
  'social_facebook',
  'social_x',
  'social_linkedin',
  'social_instagram',
  'tracking_format',
  'default_timeline_order',
  'public_tracking_enabled',
  'transparency_notice',
  'country_list',
  'email_from_name',
  'email_reply_to',
  'email_enabled',
  'backup_frequency',
  'backup_notes',
]);

const VALIDATORS: Record<string, (v: string) => string | null> = {
  primary_color: (v) => (/^#[0-9a-fA-F]{6}$/.test(v) ? null : 'Primary color must be a hex value like #0a2342.'),
  secondary_color: (v) => (/^#[0-9a-fA-F]{6}$/.test(v) ? null : 'Secondary color must be a hex value like #1d6fb8.'),
  tracking_prefix: (v) => (/^[A-Za-z0-9]{2,8}$/.test(v) ? null : 'Tracking prefix must be 2–8 letters or digits.'),
  tracking_format: (v) => (/\{SEQ\d\}/.test(v) && v.length <= 60 ? null : 'Tracking format must include a sequence token such as {SEQ6}.'),
  default_timeline_order: (v) => (['newest_first', 'oldest_first'].includes(v) ? null : 'Invalid timeline order.'),
  support_email: (v) => (v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'Contact email is not valid.'),
  website_url: (v) => (v === '' || /^https?:\/\/\S+$/i.test(v) ? null : 'Website URL must start with http:// or https://'),
  logo_url: (v) => (v === '' || /^https:\/\//i.test(v) || /^data:image\/(png|jpeg|webp);base64,/.test(v) ? null : 'Logo must be an https URL or an uploaded PNG/JPG/WebP image.'),
  favicon_url: (v) => (v === '' || /^https:\/\//i.test(v) || /^data:image\/(png|jpeg|webp|x-icon|vnd.microsoft.icon);base64,/.test(v) ? null : 'Favicon must be an https URL or an uploaded image.'),
  transparency_notice: (v) => (v.trim().length >= 20 && v.length <= 2000 ? null : 'The transparency notice must be between 20 and 2000 characters.'),
};

export default async function handler(req: Request, res: Response) {
  try {
    const { settings } = req.body as { settings?: Record<string, string> };
    if (!settings || typeof settings !== 'object') {
      res.status(400).json({ error: 'settings object required' });
      return;
    }

    const entries = Object.entries(settings).filter(([k]) => ALLOWED_KEYS.has(k));
    if (entries.length === 0) {
      res.status(400).json({ error: 'No valid setting keys provided' });
      return;
    }

    for (const [key, value] of entries) {
      const bad = VALIDATORS[key]?.(String(value));
      if (bad) { res.status(400).json({ error: bad }); return; }
    }
    const before = await db.select().from(siteSettings);
    const beforeMap = Object.fromEntries(before.map((r) => [r.key, r.value]));
    for (const [key, value] of entries) {
      await db
        .insert(siteSettings)
        .values({ key, value: String(value) })
        .onDuplicateKeyUpdate({ set: { value: String(value) } });
    }

    await writeAudit({
      req,
      action: 'settings.update',
      category: 'settings',
      entity: 'site_settings',
      previous: Object.fromEntries(entries.map(([k]) => [k, k.includes('logo') || k.includes('favicon') ? '[image]' : beforeMap[k] ?? null])),
      next: Object.fromEntries(entries.map(([k, v]) => [k, k.includes('logo') || k.includes('favicon') ? '[image]' : v])),
      detail: `Updated keys: ${entries.map(([k]) => k).join(', ')}`,
    });

    res.json({ ok: true, updated: entries.map(([k]) => k) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save settings', message: String(err) });
  }
}
