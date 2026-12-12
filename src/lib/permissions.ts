/** Administrator roles & permissions (spec Part 15.2). Shared by client (UI hiding) and server (enforcement). */
export type AdminRole = 'super_admin' | 'shipment_manager' | 'tracking_operator' | 'read_only';

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Administrator',
  shipment_manager: 'Shipment Manager',
  tracking_operator: 'Tracking Operator',
  read_only: 'Read-Only Administrator',
};
export const ALL_ROLES = Object.keys(ROLE_LABELS) as AdminRole[];

export type Permission =
  | 'shipments.read'
  | 'shipments.write'      // create / edit / archive / change courier / public toggle
  | 'shipments.delete'
  | 'events.write'         // add / edit / delete tracking events, update status
  | 'customers.read'
  | 'customers.write'
  | 'couriers.read'
  | 'couriers.manage'
  | 'reports.view'
  | 'notifications.send'
  | 'notifications.read'
  | 'audit.view'
  | 'settings.manage'
  | 'admins.manage';

const SUPER: Permission[] = [
  'shipments.read', 'shipments.write', 'shipments.delete', 'events.write', 'customers.read', 'customers.write',
  'couriers.read', 'couriers.manage', 'reports.view', 'notifications.send', 'notifications.read', 'audit.view',
  'settings.manage', 'admins.manage',
];

export const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  super_admin: SUPER,
  shipment_manager: [
    'shipments.read', 'shipments.write', 'events.write', 'customers.read', 'customers.write',
    'couriers.read', 'reports.view', 'notifications.send', 'notifications.read',
  ],
  tracking_operator: ['shipments.read', 'events.write', 'couriers.read', 'notifications.send', 'notifications.read'],
  read_only: ['shipments.read', 'couriers.read', 'notifications.read'],
};

export function normaliseRole(role: unknown): AdminRole {
  return ALL_ROLES.includes(role as AdminRole) ? (role as AdminRole) : 'read_only';
}

export function can(role: unknown, permission: Permission): boolean {
  return ROLE_PERMISSIONS[normaliseRole(role)].includes(permission);
}
