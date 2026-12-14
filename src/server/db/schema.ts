import {
  mysqlTable,
  int,
  varchar,
  text,
  timestamp,
  mysqlEnum,
  boolean,
  index,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';

// ── BetterAuth Tables ────────────────────────────────────────────────────────
export const user = mysqlTable('user', {
  id: varchar('id', { length: 36 }).primaryKey(),
  name: varchar('name', { length: 255 }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  emailVerified: boolean('email_verified').default(false),
  image: text('image'),
  isAdmin: boolean('is_admin').default(false),
  // Administrator role: super_admin | shipment_manager | tracking_operator | read_only
  role: varchar('role', { length: 30 }).notNull().default('read_only'),
  // Account status: active | disabled
  accountStatus: varchar('account_status', { length: 20 }).notNull().default('active'),
  lastLogin: timestamp('last_login'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const session = mysqlTable('session', {
  id: varchar('id', { length: 36 }).primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: varchar('token', { length: 255 }).notNull().unique(),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  userId: varchar('user_id', { length: 36 })
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const account = mysqlTable('account', {
  id: varchar('id', { length: 36 }).primaryKey(),
  accountId: varchar('account_id', { length: 255 }).notNull(),
  providerId: varchar('provider_id', { length: 255 }).notNull(),
  userId: varchar('user_id', { length: 36 })
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: varchar('password', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const verification = mysqlTable('verification', {
  id: varchar('id', { length: 36 }).primaryKey(),
  identifier: varchar('identifier', { length: 255 }).notNull(),
  value: varchar('value', { length: 255 }).notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// ── Couriers ──────────────────────────────────────────────────────────────────
export const couriers = mysqlTable('couriers', {
  id: int('id').primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  description: text('description'),
  website: varchar('website', { length: 500 }),
  // Either an https URL or a validated data: URI produced by the secure logo upload endpoint
  logoUrl: text('logo_url'),
  contactEmail: varchar('contact_email', { length: 255 }),
  contactPhone: varchar('contact_phone', { length: 100 }),
  notes: text('notes'),
  // true for the 18 built-in carriers, false for admin-created custom couriers
  isBuiltIn: int('is_built_in').notNull().default(0),
  isActive: int('is_active').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// ── Shipments ─────────────────────────────────────────────────────────────────
export const shipments = mysqlTable(
  'shipments',
  {
    id: int('id').primaryKey().autoincrement(),
    transvRef: varchar('transv_ref', { length: 30 }).notNull().unique(),
    // Optional alternate public link slug (set when the admin regenerates the shareable link)
    shareSlug: varchar('share_slug', { length: 40 }).unique(),
    courierId: int('courier_id').references(() => couriers.id),
    customerId: int('customer_id').references(() => customers.id),
    courierTrackingNumber: varchar('courier_tracking_number', { length: 255 }),
    // Status key from src/lib/shipment-status.ts, or custom_statuses.key
    status: varchar('status', { length: 100 }).notNull().default('registered'),

    // Identification
    shipmentType: varchar('shipment_type', { length: 50 }),
    courierService: varchar('courier_service', { length: 150 }),
    serviceType: varchar('service_type', { length: 100 }),
    priority: varchar('priority', { length: 30 }),
    internalReference: varchar('internal_reference', { length: 100 }),

    // Sender
    senderName: varchar('sender_name', { length: 255 }),
    senderCompany: varchar('sender_company', { length: 255 }),
    senderEmail: varchar('sender_email', { length: 255 }),
    senderPhone: varchar('sender_phone', { length: 100 }),
    senderAddress: varchar('sender_address', { length: 255 }),
    senderCity: varchar('sender_city', { length: 100 }),
    senderState: varchar('sender_state', { length: 100 }),
    senderPostalCode: varchar('sender_postal_code', { length: 20 }),
    senderCountry: varchar('sender_country', { length: 100 }),

    // Recipient
    recipientName: varchar('recipient_name', { length: 255 }),
    recipientCompany: varchar('recipient_company', { length: 255 }),
    recipientEmail: varchar('recipient_email', { length: 255 }),
    recipientPhone: varchar('recipient_phone', { length: 100 }),
    recipientAddress: varchar('recipient_address', { length: 255 }),
    recipientUnit: varchar('recipient_unit', { length: 100 }),
    recipientCity: varchar('recipient_city', { length: 100 }),
    recipientState: varchar('recipient_state', { length: 100 }),
    recipientPostalCode: varchar('recipient_postal_code', { length: 20 }),
    recipientCountry: varchar('recipient_country', { length: 100 }),

    // Package
    description: varchar('description', { length: 500 }),
    packageCategory: varchar('package_category', { length: 100 }),
    packageCount: int('package_count'),
    // weightKg column retained for backward compatibility; it now stores the weight in weightUnit.
    weightKg: varchar('weight_kg', { length: 20 }),
    weightUnit: varchar('weight_unit', { length: 10 }),
    dimLength: varchar('dim_length', { length: 20 }),
    dimWidth: varchar('dim_width', { length: 20 }),
    dimHeight: varchar('dim_height', { length: 20 }),
    dimensionUnit: varchar('dimension_unit', { length: 10 }),
    shipmentValue: varchar('shipment_value', { length: 30 }),
    currency: varchar('currency', { length: 10 }),
    specialHandling: text('special_handling'),
    deliveryInstructions: text('delivery_instructions'),

    // Scheduling (ISO date / time strings as entered by the administrator)
    pickupDate: varchar('pickup_date', { length: 50 }),
    dispatchDate: varchar('dispatch_date', { length: 50 }),
    estimatedDelivery: varchar('estimated_delivery', { length: 50 }),
    estimatedDeliveryWindow: varchar('estimated_delivery_window', { length: 100 }),
    actualDeliveryDate: varchar('actual_delivery_date', { length: 50 }),
    actualDeliveryTime: varchar('actual_delivery_time', { length: 20 }),
    // Only shown publicly when the admin explicitly records them
    deliveryLocation: varchar('delivery_location', { length: 255 }),
    deliveredToName: varchar('delivered_to_name', { length: 255 }),

    // Visibility
    publicTrackingEnabled: int('public_tracking_enabled').notNull().default(1),
    customerInfoVisible: int('customer_info_visible').notNull().default(0),
    showPackageDescription: int('show_package_description').notNull().default(1),

    // Internal only — never returned by public endpoints. (Column name kept as `notes`.)
    notes: text('notes'),

    // Lifecycle
    isArchived: int('is_archived').notNull().default(0),
    archivedAt: timestamp('archived_at'),
    createdBy: varchar('created_by', { length: 36 }),
    createdByName: varchar('created_by_name', { length: 255 }),
    // Tracking Operators only see shipments assigned to them
    assignedAdminId: varchar('assigned_admin_id', { length: 36 }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (t) => [
    // The original carrier tracking number is unique within a carrier (NULLs are allowed to repeat)
    uniqueIndex('uq_shipments_courier_tracking').on(t.courierId, t.courierTrackingNumber),
    index('idx_shipments_tracking_number').on(t.courierTrackingNumber),
    index('idx_shipments_status').on(t.status),
    index('idx_shipments_created_at').on(t.createdAt),
    index('idx_shipments_courier').on(t.courierId),
    index('idx_shipments_customer').on(t.customerId),
    index('idx_shipments_assigned').on(t.assignedAdminId),
  ],
);

// ── Customers ────────────────────────────────────────────────────────────────
export const customers = mysqlTable('customers', {
  id: int('id').primaryKey().autoincrement(),
  // Identity
  fullName: varchar('full_name', { length: 255 }).notNull(),
  companyName: varchar('company_name', { length: 255 }),
  // Contact — stored only in DB, never exposed on public pages
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 100 }),
  // Address — admin-only
  addressLine1: varchar('address_line1', { length: 255 }),
  addressLine2: varchar('address_line2', { length: 255 }),
  city: varchar('city', { length: 100 }),
  stateRegion: varchar('state_region', { length: 100 }),
  postalCode: varchar('postal_code', { length: 20 }),
  country: varchar('country', { length: 100 }),
  // Internal
  notes: text('notes'),
  isArchived: int('is_archived').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// ── Notification Logs ────────────────────────────────────────────────────────
export const notificationLogs = mysqlTable('notification_logs', {
  id: int('id').primaryKey().autoincrement(),
  shipmentId: int('shipment_id')
    .notNull()
    .references(() => shipments.id),
  // The status that triggered this notification
  triggerStatus: varchar('trigger_status', { length: 100 }).notNull(),
  // Recipient details (stored at send time, not FK — customer may change)
  recipientEmail: varchar('recipient_email', { length: 255 }),
  recipientName: varchar('recipient_name', { length: 255 }),
  // Result
  status: mysqlEnum('status', ['sent', 'failed', 'skipped']).notNull().default('sent'),
  failureReason: varchar('failure_reason', { length: 255 }),
  messageId: varchar('message_id', { length: 255 }),
  // Content snapshot so history shows exactly what was sent (or copied)
  notificationType: varchar('notification_type', { length: 50 }),
  subject: varchar('subject', { length: 500 }),
  message: text('message'),
  trackingUrl: varchar('tracking_url', { length: 500 }),
  // Who triggered it (null = automatic on status change)
  sentByAdminId: varchar('sent_by_admin_id', { length: 36 }),
  sentAt: timestamp('sent_at').defaultNow(),
});

// ── Audit Logs ────────────────────────────────────────────────────────────────
export const auditLogs = mysqlTable('audit_logs', {
  id: int('id').primaryKey().autoincrement(),
  adminId: varchar('admin_id', { length: 36 }),
  adminEmail: varchar('admin_email', { length: 255 }),
  action: varchar('action', { length: 100 }).notNull(),
  entity: varchar('entity', { length: 100 }),
  entityId: varchar('entity_id', { length: 100 }),
  // shipment | event | status | courier | customer | account | settings | notification | security | deletion
  category: varchar('category', { length: 50 }),
  previousValue: text('previous_value'),
  newValue: text('new_value'),
  detail: text('detail'),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: varchar('user_agent', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow(),
});

// ── Site Settings ─────────────────────────────────────────────────────────────
export const siteSettings = mysqlTable('site_settings', {
  id: int('id').primaryKey().autoincrement(),
  key: varchar('key', { length: 100 }).notNull().unique(),
  value: text('value'),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// ── Notification Rules ────────────────────────────────────────────────────────
// One row per shipment status. Controls whether auto-emails fire on status change.
export const notificationRules = mysqlTable('notification_rules', {
  id: int('id').primaryKey().autoincrement(),
  // The shipment status this rule applies to
  status: varchar('status', { length: 100 }).notNull().unique(),
  // Whether auto-send is enabled for this status
  enabled: boolean('enabled').notNull().default(false),
  // Optional subject override (null = use default template subject)
  customSubject: varchar('custom_subject', { length: 500 }),
  // Optional short note appended to the email body (null = no extra note)
  customBodyNote: text('custom_body_note'),
  // Who to email: 'recipient' = shipment recipient, 'sender' = shipment sender, 'both'
  recipientMode: varchar('recipient_mode', { length: 20 }).notNull().default('recipient'),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// ── Tracking Events ───────────────────────────────────────────────────────────
export const trackingEvents = mysqlTable(
  'tracking_events',
  {
    id: int('id').primaryKey().autoincrement(),
    shipmentId: int('shipment_id')
      .notNull()
      .references(() => shipments.id),
    title: varchar('title', { length: 255 }),
    status: varchar('status', { length: 100 }).notNull(),
    // Legacy combined location text; kept for older rows and as a display fallback
    location: varchar('location', { length: 255 }),
    facility: varchar('facility', { length: 255 }),
    city: varchar('city', { length: 100 }),
    stateRegion: varchar('state_region', { length: 100 }),
    country: varchar('country', { length: 100 }),
    description: text('description').notNull(),
    // false (0) = private internal note, never shown on public tracking pages
    isPublic: int('is_public').notNull().default(1),
    // Absolute instant used for ordering
    eventTime: timestamp('event_time').notNull().defaultNow(),
    // Local date/time as entered by the administrator, plus its IANA time zone, for faithful display
    eventDate: varchar('event_date', { length: 10 }),
    eventClock: varchar('event_clock', { length: 5 }),
    timeZone: varchar('time_zone', { length: 64 }),
    createdBy: varchar('created_by', { length: 36 }),
    createdByName: varchar('created_by_name', { length: 255 }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (t) => [index('idx_events_shipment_time').on(t.shipmentId, t.eventTime)],
);

// ── Custom Statuses ──────────────────────────────────────────────────────────
// Admin-defined status labels in addition to the built-in library.
export const customStatuses = mysqlTable('custom_statuses', {
  id: int('id').primaryKey().autoincrement(),
  key: varchar('key', { length: 80 }).notNull().unique(),
  label: varchar('label', { length: 120 }).notNull(),
  description: varchar('description', { length: 500 }),
  // active | completed | exception | terminal
  kind: varchar('kind', { length: 20 }).notNull().default('active'),
  isActive: int('is_active').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow(),
});


// ── Customer Support Inbox ───────────────────────────────────────────────────
export const supportMessages = mysqlTable('support_messages', {
  id: int('id').primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  subject: varchar('subject', { length: 255 }).notNull(),
  message: text('message').notNull(),
  status: varchar('status', { length: 20 }).notNull().default('unread'),
  adminReply: text('admin_reply'),
  repliedAt: timestamp('replied_at'),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => [index('idx_support_messages_status_created').on(t.status, t.createdAt)]);
