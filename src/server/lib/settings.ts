import { db } from '@/server/db/client';
import { siteSettings } from '@/server/db/schema';

export const DEFAULT_TRANSPARENCY_NOTICE =
  'Tracking information is maintained by TRANSVORA based on shipment details and updates entered by our administration. These updates are not independently verified live carrier scans. For official carrier confirmation, consult the selected courier.';

export const SETTING_DEFAULTS: Record<string, string> = {
  company_name: 'TRANSVORA',
  company_tagline: 'Moving Shipments. Connecting Destinations.',
  tracking_prefix: 'TVR',
  tracking_format: '{PREFIX}-{YEAR}-{SEQ6}',
  default_timezone: 'UTC',
  default_timeline_order: 'newest_first',
  public_tracking_enabled: 'true',
  transparency_notice: DEFAULT_TRANSPARENCY_NOTICE,
  date_format: 'YYYY-MM-DD',
  time_format: '24h',
  currency: 'USD',
  secondary_color: '#1d6fb8',
  primary_color: '#0a2342',
  font_family: 'Inter',
};

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await db.select().from(siteSettings);
  const out = { ...SETTING_DEFAULTS };
  for (const r of rows) if (r.value !== null && r.value !== '') out[r.key] = r.value;
  return out;
}
