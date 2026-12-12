import { db } from '@/server/db/client';
import { couriers } from '@/server/db/schema';

/**
 * The 18 built-in carriers (spec 3.3 / 4.1). Logos are intentionally NOT bundled: carrier logos are
 * trademarked, so an administrator uploads the officially permitted brand asset for each carrier in
 * Courier Management. Until then the UI shows a neutral text mark with the carrier name.
 */
export const DEFAULT_COURIERS: { code: string; name: string; website: string; description: string }[] = [
  { code: 'FEDEX_EXPRESS', name: 'FedEx Express', website: 'https://www.fedex.com', description: 'Time-definite international and domestic express delivery.' },
  { code: 'FEDEX_GROUND', name: 'FedEx Ground', website: 'https://www.fedex.com', description: 'Economical ground parcel delivery.' },
  { code: 'UPS', name: 'UPS', website: 'https://www.ups.com', description: 'Package delivery and supply-chain services.' },
  { code: 'UPS_EXPRESS', name: 'UPS Express', website: 'https://www.ups.com', description: 'Expedited UPS express services.' },
  { code: 'DHL_EXPRESS', name: 'DHL Express', website: 'https://www.dhl.com', description: 'International express courier services.' },
  { code: 'DHL_ECOMMERCE', name: 'DHL eCommerce', website: 'https://www.dhl.com', description: 'Cross-border e-commerce parcel delivery.' },
  { code: 'USPS', name: 'USPS', website: 'https://www.usps.com', description: 'United States Postal Service mail and parcel delivery.' },
  { code: 'ARAMEX', name: 'Aramex', website: 'https://www.aramex.com', description: 'Global logistics and transportation services.' },
  { code: 'TNT', name: 'TNT', website: 'https://www.tnt.com', description: 'Express delivery services.' },
  { code: 'DPD', name: 'DPD', website: 'https://www.dpd.com', description: 'European parcel delivery network.' },
  { code: 'ROYAL_MAIL', name: 'Royal Mail', website: 'https://www.royalmail.com', description: 'United Kingdom postal and parcel service.' },
  { code: 'CANADA_POST', name: 'Canada Post', website: 'https://www.canadapost-postescanada.ca', description: 'Canadian postal and parcel service.' },
  { code: 'AUSTRALIA_POST', name: 'Australia Post', website: 'https://auspost.com.au', description: 'Australian postal and parcel service.' },
  { code: 'EMS', name: 'EMS', website: 'https://www.ems.post', description: 'International Express Mail Service operated by postal administrations.' },
  { code: 'SF_EXPRESS', name: 'SF Express', website: 'https://www.sf-express.com', description: 'Express delivery across China and internationally.' },
  { code: 'GLS', name: 'GLS', website: 'https://gls-group.com', description: 'European ground parcel services.' },
  { code: 'ONTRAC', name: 'OnTrac', website: 'https://www.ontrac.com', description: 'Regional United States parcel delivery.' },
  { code: 'LASERSHIP', name: 'LaserShip', website: 'https://www.lasership.com', description: 'Regional United States last-mile delivery.' },
];

/** Idempotent: inserts only carriers whose code is missing. Returns how many were added. */
export async function seedDefaultCouriers(): Promise<number> {
  const existing = await db.select({ code: couriers.code }).from(couriers);
  const have = new Set(existing.map((c) => c.code));
  const missing = DEFAULT_COURIERS.filter((c) => !have.has(c.code));
  if (missing.length === 0) return 0;
  await db.insert(couriers).values(
    missing.map((c) => ({ code: c.code, name: c.name, website: c.website, description: c.description, isBuiltIn: 1, isActive: 1 })),
  );
  return missing.length;
}
