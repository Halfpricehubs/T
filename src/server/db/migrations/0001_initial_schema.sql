CREATE TABLE IF NOT EXISTS `user` (
  id varchar(36) NOT NULL PRIMARY KEY,
  name varchar(255) NULL,
  email varchar(255) NOT NULL,
  email_verified boolean DEFAULT false,
  image text NULL,
  is_admin boolean DEFAULT false,
  role varchar(30) NOT NULL DEFAULT 'read_only',
  account_status varchar(20) NOT NULL DEFAULT 'active',
  last_login timestamp NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY user_email_unique (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS session (
  id varchar(36) NOT NULL PRIMARY KEY,
  expires_at timestamp NOT NULL,
  token varchar(255) NOT NULL,
  ip_address varchar(45) NULL,
  user_agent text NULL,
  user_id varchar(36) NOT NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY session_token_unique (token),
  CONSTRAINT session_user_fk FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS account (
  id varchar(36) NOT NULL PRIMARY KEY,
  account_id varchar(255) NOT NULL,
  provider_id varchar(255) NOT NULL,
  user_id varchar(36) NOT NULL,
  access_token text NULL,
  refresh_token text NULL,
  id_token text NULL,
  access_token_expires_at timestamp NULL,
  refresh_token_expires_at timestamp NULL,
  scope text NULL,
  password varchar(255) NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT account_user_fk FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS verification (
  id varchar(36) NOT NULL PRIMARY KEY,
  identifier varchar(255) NOT NULL,
  value varchar(255) NOT NULL,
  expires_at timestamp NOT NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS couriers (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name varchar(255) NOT NULL,
  code varchar(50) NOT NULL,
  description text NULL,
  website varchar(500) NULL,
  logo_url text NULL,
  contact_email varchar(255) NULL,
  contact_phone varchar(100) NULL,
  notes text NULL,
  is_built_in int NOT NULL DEFAULT 0,
  is_active int NOT NULL DEFAULT 1,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY couriers_code_unique (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customers (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  full_name varchar(255) NOT NULL,
  company_name varchar(255) NULL,
  email varchar(255) NULL,
  phone varchar(100) NULL,
  address_line1 varchar(255) NULL,
  address_line2 varchar(255) NULL,
  city varchar(100) NULL,
  state_region varchar(100) NULL,
  postal_code varchar(20) NULL,
  country varchar(100) NULL,
  notes text NULL,
  is_archived int NOT NULL DEFAULT 0,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS shipments (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  transv_ref varchar(30) NOT NULL,
  share_slug varchar(40) NULL,
  courier_id int NULL,
  customer_id int NULL,
  courier_tracking_number varchar(255) NULL,
  status varchar(100) NOT NULL DEFAULT 'registered',
  shipment_type varchar(50) NULL,
  courier_service varchar(150) NULL,
  service_type varchar(100) NULL,
  priority varchar(30) NULL,
  internal_reference varchar(100) NULL,
  sender_name varchar(255) NULL,
  sender_company varchar(255) NULL,
  sender_email varchar(255) NULL,
  sender_phone varchar(100) NULL,
  sender_address varchar(255) NULL,
  sender_city varchar(100) NULL,
  sender_state varchar(100) NULL,
  sender_postal_code varchar(20) NULL,
  sender_country varchar(100) NULL,
  recipient_name varchar(255) NULL,
  recipient_company varchar(255) NULL,
  recipient_email varchar(255) NULL,
  recipient_phone varchar(100) NULL,
  recipient_address varchar(255) NULL,
  recipient_unit varchar(100) NULL,
  recipient_city varchar(100) NULL,
  recipient_state varchar(100) NULL,
  recipient_postal_code varchar(20) NULL,
  recipient_country varchar(100) NULL,
  description varchar(500) NULL,
  package_category varchar(100) NULL,
  package_count int NULL,
  weight_kg varchar(20) NULL,
  weight_unit varchar(10) NULL,
  dim_length varchar(20) NULL,
  dim_width varchar(20) NULL,
  dim_height varchar(20) NULL,
  dimension_unit varchar(10) NULL,
  shipment_value varchar(30) NULL,
  currency varchar(10) NULL,
  special_handling text NULL,
  delivery_instructions text NULL,
  pickup_date varchar(50) NULL,
  dispatch_date varchar(50) NULL,
  estimated_delivery varchar(50) NULL,
  estimated_delivery_window varchar(100) NULL,
  actual_delivery_date varchar(50) NULL,
  actual_delivery_time varchar(20) NULL,
  delivery_location varchar(255) NULL,
  delivered_to_name varchar(255) NULL,
  public_tracking_enabled int NOT NULL DEFAULT 1,
  customer_info_visible int NOT NULL DEFAULT 0,
  show_package_description int NOT NULL DEFAULT 1,
  notes text NULL,
  is_archived int NOT NULL DEFAULT 0,
  archived_at timestamp NULL,
  created_by varchar(36) NULL,
  created_by_name varchar(255) NULL,
  assigned_admin_id varchar(36) NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY shipments_transv_ref_unique (transv_ref),
  UNIQUE KEY shipments_share_slug_unique (share_slug),
  UNIQUE KEY uq_shipments_courier_tracking (courier_id, courier_tracking_number),
  KEY idx_shipments_tracking_number (courier_tracking_number),
  KEY idx_shipments_status (status),
  KEY idx_shipments_created_at (created_at),
  KEY idx_shipments_courier (courier_id),
  KEY idx_shipments_customer (customer_id),
  KEY idx_shipments_assigned (assigned_admin_id),
  CONSTRAINT shipments_courier_fk FOREIGN KEY (courier_id) REFERENCES couriers(id),
  CONSTRAINT shipments_customer_fk FOREIGN KEY (customer_id) REFERENCES customers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tracking_events (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  shipment_id int NOT NULL,
  title varchar(255) NULL,
  status varchar(100) NOT NULL,
  location varchar(255) NULL,
  facility varchar(255) NULL,
  city varchar(100) NULL,
  state_region varchar(100) NULL,
  country varchar(100) NULL,
  description text NOT NULL,
  is_public int NOT NULL DEFAULT 1,
  event_time timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  event_date varchar(10) NULL,
  event_clock varchar(5) NULL,
  time_zone varchar(64) NULL,
  created_by varchar(36) NULL,
  created_by_name varchar(255) NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_events_shipment_time (shipment_id, event_time),
  CONSTRAINT tracking_events_shipment_fk FOREIGN KEY (shipment_id) REFERENCES shipments(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notification_logs (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  shipment_id int NOT NULL,
  trigger_status varchar(100) NOT NULL,
  recipient_email varchar(255) NULL,
  recipient_name varchar(255) NULL,
  status enum('sent','failed','skipped') NOT NULL DEFAULT 'sent',
  failure_reason varchar(255) NULL,
  message_id varchar(255) NULL,
  notification_type varchar(50) NULL,
  subject varchar(500) NULL,
  message text NULL,
  tracking_url varchar(500) NULL,
  sent_by_admin_id varchar(36) NULL,
  sent_at timestamp DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT notification_logs_shipment_fk FOREIGN KEY (shipment_id) REFERENCES shipments(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  admin_id varchar(36) NULL,
  admin_email varchar(255) NULL,
  action varchar(100) NOT NULL,
  entity varchar(100) NULL,
  entity_id varchar(100) NULL,
  category varchar(50) NULL,
  previous_value text NULL,
  new_value text NULL,
  detail text NULL,
  ip_address varchar(45) NULL,
  user_agent varchar(500) NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `key` varchar(100) NOT NULL,
  value text NULL,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY site_settings_key_unique (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notification_rules (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  status varchar(100) NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  custom_subject varchar(500) NULL,
  custom_body_note text NULL,
  recipient_mode varchar(20) NOT NULL DEFAULT 'recipient',
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY notification_rules_status_unique (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS custom_statuses (
  id int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `key` varchar(80) NOT NULL,
  label varchar(120) NOT NULL,
  description varchar(500) NULL,
  kind varchar(20) NOT NULL DEFAULT 'active',
  is_active int NOT NULL DEFAULT 1,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY custom_statuses_key_unique (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
