import type { Request, Response } from 'express';
import { getSettings } from '@/server/lib/settings';

/** Public, non-sensitive branding/contact settings used by the website header, footer and tracking pages. */
export default async function handler(_req: Request, res: Response) {
  try {
    const s = await getSettings();
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({
      companyName: s.company_name,
      tagline: s.company_tagline,
      supportEmail: s.support_email ?? null,
      supportPhone: s.support_phone ?? null,
      businessAddress: s.business_address ?? null,
      websiteUrl: s.website_url ?? null,
      logoUrl: s.logo_url ?? null,
      primaryColor: s.primary_color,
      secondaryColor: s.secondary_color,
      fontFamily: s.font_family,
      social: { facebook: s.social_facebook ?? null, x: s.social_x ?? null, linkedin: s.social_linkedin ?? null, instagram: s.social_instagram ?? null },
      publicTrackingEnabled: s.public_tracking_enabled !== 'false',
      defaultTimezone: s.default_timezone,
      transparencyNotice: s.transparency_notice,
      timelineOrder: s.default_timeline_order,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load site settings', message: String(err) });
  }
}
