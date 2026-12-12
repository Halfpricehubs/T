/**
 * TRANSVORA shipment status library (spec Part 9).
 * Shared by client and server. Statuses are stored as snake_case keys.
 * Administrators may add custom statuses (custom_statuses table); those are
 * merged in at runtime through getStatusConfig(status, customStatuses).
 */

export type StatusKind = 'active' | 'completed' | 'exception' | 'terminal';

export type StatusCategory =
  | 'Shipment registration'
  | 'Pickup'
  | 'Transit'
  | 'Customs'
  | 'Delivery'
  | 'Exceptions'
  | 'Returns'
  | 'Other'
  | 'Custom';

export interface StatusConfig {
  key: string;
  label: string;
  category: StatusCategory;
  /** active = in progress, completed = milestone done, exception = needs attention, terminal = shipment lifecycle ended */
  kind: StatusKind;
  description: string;
  /** Tailwind classes for badge */
  color: string;
  dotColor: string;
  /** 0 registered · 1 picked up · 2 in transit · 3 out for delivery · 4 delivered */
  step: number;
}

const KIND_STYLE: Record<StatusKind, { color: string; dotColor: string }> = {
  active: { color: 'bg-secondary/15 text-secondary', dotColor: 'bg-secondary' },
  completed: { color: 'bg-success/15 text-success', dotColor: 'bg-success' },
  exception: { color: 'bg-destructive/15 text-destructive', dotColor: 'bg-destructive' },
  terminal: { color: 'bg-muted text-muted-foreground', dotColor: 'bg-muted-foreground' },
};
const PENDING_STYLE = { color: 'bg-warning/15 text-warning', dotColor: 'bg-warning' };

type Def = [key: string, label: string, kind: StatusKind, step: number, description: string, pending?: boolean];

function build(category: StatusCategory, defs: Def[]): StatusConfig[] {
  return defs.map(([key, label, kind, step, description, pending]) => ({
    key,
    label,
    category,
    kind,
    description,
    step,
    ...(pending ? PENDING_STYLE : KIND_STYLE[kind]),
  }));
}

const LIBRARY: StatusConfig[] = [
  ...build('Shipment registration', [
    ['draft', 'Draft', 'terminal', 0, 'This shipment record is still being prepared.', true],
    ['shipment_information_received', 'Shipment Information Received', 'active', 0, 'Shipment details have been received and recorded.', true],
    ['registered', 'Shipment Registered', 'active', 0, 'The shipment has been registered with TRANSVORA.', true],
    ['shipping_label_created', 'Shipping Label Created', 'active', 0, 'A shipping label has been created for this shipment.', true],
    ['shipment_accepted', 'Shipment Accepted', 'active', 0, 'The shipment has been accepted for handling.'],
  ]),
  ...build('Pickup', [
    ['pickup_scheduled', 'Pickup Scheduled', 'active', 0, 'A pickup has been scheduled.', true],
    ['awaiting_pickup', 'Awaiting Pickup', 'active', 0, 'The shipment is waiting to be picked up.', true],
    ['picked_up', 'Package Picked Up', 'completed', 1, 'The package has been picked up.'],
  ]),
  ...build('Transit', [
    ['in_transit', 'In Transit', 'active', 2, 'The shipment is on its way.'],
    ['arrived_at_facility', 'Arrived at Facility', 'active', 2, 'The shipment arrived at a facility.'],
    ['departed_facility', 'Departed Facility', 'active', 2, 'The shipment left a facility.'],
    ['arrived_at_sorting_facility', 'Arrived at Sorting Facility', 'active', 2, 'The shipment arrived at a sorting facility.'],
    ['departed_sorting_facility', 'Departed Sorting Facility', 'active', 2, 'The shipment left a sorting facility.'],
    ['in_international_transit', 'In International Transit', 'active', 2, 'The shipment is travelling internationally.'],
    ['transferred_to_another_facility', 'Transferred to Another Facility', 'active', 2, 'The shipment was transferred to another facility.'],
    ['arrived_at_destination_facility', 'Arrived at Destination Facility', 'active', 2, 'The shipment arrived at the destination facility.'],
  ]),
  ...build('Customs', [
    ['customs_clearance_in_progress', 'Customs Clearance in Progress', 'active', 2, 'The shipment is going through customs clearance.', true],
    ['customs_documentation_required', 'Customs Documentation Required', 'exception', 2, 'Additional customs documentation is required.'],
    ['customs_inspection', 'Customs Inspection', 'active', 2, 'The shipment is being inspected by customs.', true],
    ['customs_clearance_completed', 'Customs Clearance Completed', 'completed', 2, 'Customs clearance has been completed.'],
    ['customs_hold', 'Customs Hold', 'exception', 2, 'The shipment is being held by customs.'],
  ]),
  ...build('Delivery', [
    ['out_for_delivery', 'Out for Delivery', 'active', 3, 'The shipment is out for delivery.'],
    ['delivery_attempted', 'Delivery Attempted', 'exception', 3, 'A delivery attempt was made.'],
    ['delivery_rescheduled', 'Delivery Rescheduled', 'active', 3, 'Delivery has been rescheduled.', true],
    ['available_for_pickup', 'Available for Pickup', 'active', 3, 'The shipment is available for pickup.', true],
    ['delivered', 'Delivered', 'terminal', 4, 'The shipment has been delivered.'],
  ]),
  ...build('Exceptions', [
    ['delayed', 'Shipment Delayed', 'exception', 2, 'The shipment has been delayed.', true],
    ['exception', 'Delivery Exception', 'exception', 2, 'A delivery exception has occurred.'],
    ['incorrect_address', 'Incorrect Address', 'exception', 3, 'The delivery address needs to be corrected.'],
    ['recipient_unavailable', 'Recipient Unavailable', 'exception', 3, 'The recipient was unavailable.'],
    ['held_at_facility', 'Held at Facility', 'exception', 2, 'The shipment is being held at a facility.'],
    ['damaged_shipment', 'Damaged Shipment', 'exception', 2, 'The shipment was reported damaged.'],
    ['shipment_under_investigation', 'Shipment Under Investigation', 'exception', 2, 'The shipment is under investigation.'],
  ]),
  ...build('Returns', [
    ['return_initiated', 'Return Initiated', 'active', 0, 'A return has been initiated.', true],
    ['return_in_transit', 'Return in Transit', 'active', 2, 'The return shipment is in transit.'],
    ['returned', 'Returned to Sender', 'terminal', 0, 'The shipment was returned to the sender.'],
  ]),
  ...build('Other', [
    ['cancelled', 'Shipment Cancelled', 'terminal', 0, 'The shipment has been cancelled.'],
    ['on_hold', 'Shipment On Hold', 'exception', 0, 'The shipment is on hold.', true],
  ]),
];

export const STATUS_CONFIG: Record<string, StatusConfig> = Object.fromEntries(LIBRARY.map((s) => [s.key, s]));
export const ALL_STATUSES: string[] = LIBRARY.map((s) => s.key);
/** Statuses that can be chosen on a non-draft shipment */
export const SELECTABLE_STATUSES: string[] = ALL_STATUSES.filter((s) => s !== 'draft');
export const STATUS_CATEGORIES: StatusCategory[] = [
  'Shipment registration', 'Pickup', 'Transit', 'Customs', 'Delivery', 'Exceptions', 'Returns', 'Other',
];

export interface CustomStatus {
  key: string;
  label: string;
  description?: string | null;
  kind?: string | null;
}

/** Normalise an admin-entered label into a storage key */
export function customStatusKey(label: string): string {
  return 'custom_' + label.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
}

export function getStatusConfig(status: string, custom: CustomStatus[] = []): StatusConfig {
  const known = STATUS_CONFIG[status];
  if (known) return known;
  const c = custom.find((x) => x.key === status);
  if (c) {
    const kind = (['active', 'completed', 'exception', 'terminal'].includes(c.kind ?? '') ? c.kind : 'active') as StatusKind;
    return {
      key: c.key, label: c.label, category: 'Custom', kind,
      description: c.description ?? '', step: 2, ...KIND_STYLE[kind],
    };
  }
  // Unknown key: show a readable label rather than hiding the record
  return {
    key: status,
    label: status ? status.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()) : 'Unknown',
    category: 'Custom', kind: 'active', description: '', step: 2, ...KIND_STYLE.active,
  };
}

export const isTerminalStatus = (s: string) => getStatusConfig(s).kind === 'terminal';
export const isExceptionStatus = (s: string) => getStatusConfig(s).kind === 'exception';

/** Dashboard grouping */
export const DASHBOARD_GROUPS = {
  draft: ['draft'],
  registered: ['shipment_information_received', 'registered', 'shipping_label_created', 'shipment_accepted', 'pickup_scheduled', 'awaiting_pickup'],
  inTransit: [
    'picked_up', 'in_transit', 'arrived_at_facility', 'departed_facility', 'arrived_at_sorting_facility',
    'departed_sorting_facility', 'in_international_transit', 'transferred_to_another_facility',
    'arrived_at_destination_facility', 'customs_clearance_in_progress', 'customs_inspection', 'customs_clearance_completed',
  ],
  outForDelivery: ['out_for_delivery', 'delivery_rescheduled', 'available_for_pickup'],
  delivered: ['delivered'],
  delayed: ['delayed'],
  exception: [
    'exception', 'customs_documentation_required', 'customs_hold', 'delivery_attempted', 'incorrect_address',
    'recipient_unavailable', 'held_at_facility', 'damaged_shipment', 'shipment_under_investigation', 'on_hold',
  ],
  cancelled: ['cancelled'],
} as const;

export const CARRIER_PROGRESS_STEPS = ['Registered', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered'];
