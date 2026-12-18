import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { shipments, trackingEvents, couriers, customStatuses } from '../../db/schema.js';
import { eq, or, and, ne, asc } from 'drizzle-orm';
import { getStatusConfig } from '@/lib/shipment-status';
import { getSettings } from '@/server/lib/settings';

const NOT_FOUND = "We couldn't find a shipment matching the tracking number provided. Please verify the number and try again.";

function maskName(name: string | null): string | null {
  if (!name) return null;
  return name.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + '***').join(' ');
}

/**
 * PUBLIC tracking lookup. Returns only fields that are safe to show publicly:
 * no emails, phone numbers, street addresses, internal notes, private events or audit data.
 * Private / archived / draft shipments are indistinguishable from non-existent ones.
 */
export default async function handler(req: Request, res: Response) {
  try {
    const ref = typeof req.query.ref === 'string' ? req.query.ref.trim() : '';
    if (!ref) return res.status(400).json({ error: 'Please enter a tracking number.' });
    if (ref.length > 100) return res.status(404).json({ error: NOT_FOUND });
    const carrierId = typeof req.query.carrier === 'string' && /^\d+$/.test(req.query.carrier) ? Number(req.query.carrier) : null;

    const settings = await getSettings();
    if (settings.public_tracking_enabled === 'false') {
      return res.status(503).json({ error: 'Public tracking is temporarily unavailable. Please contact support.' });
    }

    const upper = ref.toUpperCase();
    const rows = await db
      .select()
      .from(shipments)
      .leftJoin(couriers, eq(shipments.courierId, couriers.id))
      .where(and(
        or(eq(shipments.transvRef, upper), eq(shipments.shareSlug, upper), eq(shipments.courierTrackingNumber, ref)),
        eq(shipments.isArchived, 0),
        eq(shipments.publicTrackingEnabled, 1),
        ne(shipments.status, 'draft'),
      ))
      .limit(25);

    if (!rows.length) return res.status(404).json({ error: NOT_FOUND });

    // A TRANSVORA reference / share link is unique and always wins over carrier-number matches
    let match = rows.find((r) => r.shipments.transvRef === upper || r.shipments.shareSlug === upper);
    if (!match) {
      let candidates = rows;
      if (carrierId !== null) candidates = rows.filter((r) => r.shipments.courierId === carrierId);
      if (candidates.length > 1) {
        // The same carrier number exists under several carriers: make the customer choose, never guess
        return res.json({
          ambiguous: true,
          options: candidates.map((r) => ({ courierId: r.shipments.courierId, courierName: r.couriers?.name ?? 'Unspecified carrier', courierLogo: r.couriers?.logoUrl ?? null, courierWebsite: r.couriers?.website ?? null })),
        });
      }
      match = candidates[0];
    }
    if (!match) return res.status(404).json({ error: NOT_FOUND });

    const s = match.shipments;
    const courier = match.couriers;
    const custom = await db.select().from(customStatuses);
    const cfg = getStatusConfig(s.status, custom);

    const events = await db
      .select()
      .from(trackingEvents)
      .where(and(eq(trackingEvents.shipmentId, s.id), eq(trackingEvents.isPublic, 1)))
      .orderBy(asc(trackingEvents.eventTime), asc(trackingEvents.id));

    const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
    const host = (req.headers['x-forwarded-host'] as string | undefined) ?? req.get('host');
    const delivered = s.status === 'delivered';

    return res.json({
      shipment: {
        transvRef: s.transvRef,
        originalTrackingNumber: s.courierTrackingNumber,
        status: s.status,
        statusLabel: cfg.label,
        statusDescription: cfg.description,
        statusKind: cfg.kind,
        step: cfg.step,
        serviceName: s.courierService || s.serviceType || null,
        description: s.showPackageDescription ? s.description : null,
        estimatedDelivery: s.estimatedDelivery,
        estimatedDeliveryWindow: s.estimatedDeliveryWindow,
        shipmentDate: s.dispatchDate || s.pickupDate || (s.createdAt ? s.createdAt.toISOString().slice(0, 10) : null),
        // City-level only: never street addresses
        origin: { city: s.senderCity, state: s.senderState, country: s.senderCountry },
        destination: { city: s.recipientCity, state: s.recipientState, country: s.recipientCountry },
        recipientName: s.customerInfoVisible ? maskName(s.recipientName) : null,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        trackingUrl: `${proto}://${host}/track/${s.shareSlug ?? s.transvRef}`,
        delivery: delivered
          ? {
              date: s.actualDeliveryDate,
              time: s.actualDeliveryTime,
              location: s.deliveryLocation,
              // Only shown when the administrator both recorded it and allowed customer information to be visible
              receivedBy: s.customerInfoVisible ? s.deliveredToName : null,
            }
          : null,
      },
      courier: courier ? { id: courier.id, name: courier.name, code: courier.code, logo: courier.logoUrl, website: courier.website } : null,
      events: events.map((e, i) => {
        const ecfg = getStatusConfig(e.status, custom);
        return {
          id: e.id,
          sequence: i + 1,
          title: e.title || (e.status === 'update' ? 'Tracking update' : ecfg.label),
          status: e.status,
          statusLabel: e.status === 'update' ? 'Update' : ecfg.label,
          statusKind: ecfg.kind,
          description: e.description,
          facility: e.facility,
          city: e.city,
          stateRegion: e.stateRegion,
          country: e.country,
          location: e.facility || e.city || e.country ? null : e.location,
          eventTime: e.eventTime,
          eventDate: e.eventDate,
          eventClock: e.eventClock,
          timeZone: e.timeZone,
        };
      }),
      timelineOrder: settings.default_timeline_order === 'oldest_first' ? 'oldest_first' : 'newest_first',
      notice: settings.transparency_notice,
      brand: { name: settings.company_name, supportEmail: settings.support_email ?? null, supportPhone: settings.support_phone ?? null },
    });
  } catch (error) {
    console.error('Track API error:', error);
    return res.status(500).json({ error: 'Something went wrong while looking up that shipment. Please try again.' });
  }
}
