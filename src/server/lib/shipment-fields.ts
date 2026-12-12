import { SELECTABLE_STATUSES } from '@/lib/shipment-status';

type Dict = Record<string, unknown>;

const STRING_FIELDS: Record<string, number> = {
  shipmentType: 50, courierService: 150, serviceType: 100, priority: 30, internalReference: 100,
  senderName: 255, senderCompany: 255, senderPhone: 100, senderAddress: 255, senderCity: 100, senderState: 100, senderPostalCode: 20, senderCountry: 100,
  recipientName: 255, recipientCompany: 255, recipientPhone: 100, recipientAddress: 255, recipientUnit: 100, recipientCity: 100, recipientState: 100, recipientPostalCode: 20, recipientCountry: 100,
  description: 500, packageCategory: 100, weightUnit: 10, dimensionUnit: 10, currency: 10,
  specialHandling: 5000, deliveryInstructions: 5000, estimatedDeliveryWindow: 100,
  deliveryLocation: 255, deliveredToName: 255, notes: 10000,
};
const EMAIL_FIELDS = ['senderEmail', 'recipientEmail'];
const DATE_FIELDS = ['pickupDate', 'dispatchDate', 'estimatedDelivery', 'actualDeliveryDate'];
const NUMBER_FIELDS = ['weightKg', 'dimLength', 'dimWidth', 'dimHeight', 'shipmentValue'];
const BOOL_FIELDS = ['publicTrackingEnabled', 'customerInfoVisible', 'showPackageDescription'];

const FIELD_LABELS: Record<string, string> = {
  senderEmail: 'Sender email', recipientEmail: 'Recipient email', pickupDate: 'Pickup date', dispatchDate: 'Dispatch date',
  estimatedDelivery: 'Estimated delivery date', actualDeliveryDate: 'Actual delivery date', weightKg: 'Package weight',
  dimLength: 'Length', dimWidth: 'Width', dimHeight: 'Height', shipmentValue: 'Shipment value', actualDeliveryTime: 'Delivery time',
};

export interface ParsedShipment {
  values: Dict;
  errors: string[];
}

const toBool = (v: unknown) => (v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0);

/**
 * Validates and normalises a shipment request body. Only known fields are returned (mass-assignment safe).
 * `partial` = only validate fields that are present (used by PUT).
 */
export function parseShipmentBody(body: Dict, opts: { partial: boolean; draft: boolean; extraStatuses?: string[] }): ParsedShipment {
  const values: Dict = {};
  const errors: string[] = [];
  const has = (k: string) => body[k] !== undefined;

  for (const [k, max] of Object.entries(STRING_FIELDS)) {
    if (!has(k)) continue;
    const s = String(body[k] ?? '').trim();
    if (s.length > max) errors.push(`${k} is too long (max ${max} characters).`);
    values[k] = s === '' ? null : s;
  }
  for (const k of EMAIL_FIELDS) {
    if (!has(k)) continue;
    const s = String(body[k] ?? '').trim();
    if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) errors.push(`${FIELD_LABELS[k]} is not a valid email address.`);
    values[k] = s || null;
  }
  for (const k of DATE_FIELDS) {
    if (!has(k)) continue;
    const s = String(body[k] ?? '').trim();
    if (s && (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s)))) errors.push(`${FIELD_LABELS[k]} must be a valid date.`);
    values[k] = s || null;
  }
  if (has('actualDeliveryTime')) {
    const s = String(body.actualDeliveryTime ?? '').trim();
    if (s && !/^\d{2}:\d{2}$/.test(s)) errors.push('Delivery time must be in HH:MM format.');
    values.actualDeliveryTime = s || null;
  }
  for (const k of NUMBER_FIELDS) {
    if (!has(k)) continue;
    const s = String(body[k] ?? '').trim();
    if (s && (!/^\d+(\.\d+)?$/.test(s) || Number(s) < 0)) errors.push(`${FIELD_LABELS[k]} must be a positive number.`);
    values[k] = s || null;
  }
  if (has('packageCount')) {
    const s = String(body.packageCount ?? '').trim();
    if (s && (!/^\d+$/.test(s) || Number(s) < 1 || Number(s) > 9999)) errors.push('Number of packages must be a whole number of at least 1.');
    values.packageCount = s ? Number(s) : null;
  }
  for (const k of BOOL_FIELDS) if (has(k)) values[k] = toBool(body[k]);

  if (has('courierTrackingNumber')) {
    const s = String(body.courierTrackingNumber ?? '').trim();
    if (s.length > 255) errors.push('Courier tracking number is too long.');
    values.courierTrackingNumber = s === '' ? null : s;
  }
  for (const k of ['courierId', 'customerId']) {
    if (!has(k)) continue;
    const raw = body[k];
    if (raw === null || raw === '' || raw === undefined) values[k] = null;
    else if (!/^\d+$/.test(String(raw))) errors.push(`Invalid ${k}.`);
    else values[k] = Number(raw);
  }
  if (has('assignedAdminId')) values.assignedAdminId = body.assignedAdminId ? String(body.assignedAdminId).slice(0, 36) : null;

  if (has('status')) {
    const s = String(body.status);
    const allowed = [...SELECTABLE_STATUSES, 'draft', ...(opts.extraStatuses ?? [])];
    if (!allowed.includes(s)) errors.push('Unknown shipment status.');
    values.status = s;
  }

  // Cross-field rules
  const d = (k: string) => (values[k] ?? (opts.partial ? undefined : null)) as string | null | undefined;
  if (d('pickupDate') && d('estimatedDelivery') && (d('estimatedDelivery') as string) < (d('pickupDate') as string)) {
    errors.push('Estimated delivery cannot be earlier than the pickup date.');
  }

  // Required fields for a real (non-draft) shipment
  if (!opts.draft) {
    const need: [string, string][] = [
      ['courierTrackingNumber', 'Original courier tracking number'],
      ['senderName', 'Sender name'], ['senderCity', 'Sender city'], ['senderCountry', 'Sender country'],
      ['recipientName', 'Recipient name'], ['recipientCity', 'Recipient city'], ['recipientCountry', 'Recipient country'],
      ['description', 'Package description'],
    ];
    for (const [k, label] of need) {
      if (opts.partial && !has(k)) continue;
      if (!values[k]) errors.push(`${label} is required.`);
    }
    if (!opts.partial || has('courierId')) if (!values.courierId) errors.push('Please select a courier company.');
  }
  return { values, errors };
}
