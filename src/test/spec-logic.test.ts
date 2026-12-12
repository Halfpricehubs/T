import { describe, it, expect } from 'vitest';
import { can } from '@/lib/permissions';
import { getStatusConfig, ALL_STATUSES, customStatusKey } from '@/lib/shipment-status';
import { parseShipmentBody } from '@/server/lib/shipment-fields';
import { parseEventBody } from '@/server/lib/event-fields';
import { validateLogo } from '@/server/lib/logo';
import { zonedToUtc } from '@/server/lib/time';

describe('roles', () => {
  it('enforces the permission matrix', () => {
    expect(can('super_admin', 'settings.manage')).toBe(true);
    expect(can('shipment_manager', 'shipments.delete')).toBe(false);
    expect(can('tracking_operator', 'events.write')).toBe(true);
    expect(can('tracking_operator', 'shipments.write')).toBe(false);
    expect(can('read_only', 'events.write')).toBe(false);
    expect(can('nonsense', 'shipments.read')).toBe(true); // unknown role falls back to read-only
    expect(can('nonsense', 'shipments.write')).toBe(false);
  });
});

describe('statuses', () => {
  it('includes every status in the spec library and resolves custom ones', () => {
    expect(ALL_STATUSES.length).toBeGreaterThanOrEqual(36);
    expect(getStatusConfig('delivered').kind).toBe('terminal');
    expect(getStatusConfig('custom_x', [{ key: 'custom_x', label: 'X' }]).label).toBe('X');
    expect(customStatusKey('Held for Inspection!')).toBe('custom_held_for_inspection');
  });
});

describe('shipment validation', () => {
  it('requires core fields for live shipments but not drafts', () => {
    expect(parseShipmentBody({}, { partial: false, draft: false }).errors.length).toBeGreaterThan(3);
    expect(parseShipmentBody({ senderName: 'A' }, { partial: false, draft: true }).errors).toEqual([]);
  });
  it('rejects bad emails, dates and delivery before pickup', () => {
    const r = parseShipmentBody({ senderEmail: 'nope', pickupDate: '2026-05-10', estimatedDelivery: '2026-05-01' }, { partial: true, draft: true });
    expect(r.errors.join(' ')).toMatch(/email/i);
    expect(r.errors.join(' ')).toMatch(/earlier than the pickup/i);
  });
  it('ignores unknown fields (mass-assignment safe)', () => {
    expect(parseShipmentBody({ transvRef: 'HACK', isArchived: 1, senderName: 'A' }, { partial: true, draft: true }).values).toEqual({ senderName: 'A' });
  });
});

describe('events', () => {
  it('computes UTC instant from local time + zone', () => {
    const d = zonedToUtc('2026-01-15', '10:00', 'America/New_York');
    expect(d?.toISOString()).toBe('2026-01-15T15:00:00.000Z');
    const lagos = zonedToUtc('2026-01-15', '10:00', 'Africa/Lagos');
    expect(lagos?.toISOString()).toBe('2026-01-15T09:00:00.000Z');
  });
  it('requires title, description and date', () => {
    const r = parseEventBody({}, { partial: false, extraStatuses: [], defaultTimeZone: 'UTC' });
    expect(r.errors.length).toBeGreaterThanOrEqual(3);
  });
});

describe('logo upload', () => {
  it('rejects SVG and fake images, accepts https URLs', () => {
    expect(validateLogo('data:image/svg+xml;base64,PHN2Zz4=').ok).toBe(false);
    expect(validateLogo('data:image/png;base64,' + Buffer.from('not a png').toString('base64')).ok).toBe(false);
    expect(validateLogo('https://example.com/a.png').ok).toBe(true);
    expect(validateLogo('javascript:alert(1)').ok).toBe(false);
  });
});
