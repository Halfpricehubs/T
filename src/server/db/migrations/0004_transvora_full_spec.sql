-- TRANSVORA full-specification upgrade.
-- Safe to re-run (uses IF NOT EXISTS, same convention as 0003). Run against the application database
-- BEFORE deploying the new code:  mysql < 0004_transvora_full_spec.sql   (or paste into your DB console)

-- ── Administrators (BetterAuth `user` table) ─────────────────────────────────
ALTER TABLE `user`
  ADD COLUMN IF NOT EXISTS role VARCHAR(30) NOT NULL DEFAULT 'read_only',
  ADD COLUMN IF NOT EXISTS account_status VARCHAR(20) NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS last_login TIMESTAMP NULL;
-- Existing administrators become Super Administrators so nobody is locked out
UPDATE `user` SET role = 'super_admin' WHERE is_admin = 1 AND role = 'read_only';

-- ── Couriers ─────────────────────────────────────────────────────────────────
ALTER TABLE couriers
  ADD COLUMN IF NOT EXISTS description TEXT NULL AFTER code,
  ADD COLUMN IF NOT EXISTS is_built_in INT NOT NULL DEFAULT 0;
ALTER TABLE couriers MODIFY COLUMN logo_url TEXT NULL;

-- ── Shipments ────────────────────────────────────────────────────────────────
ALTER TABLE shipments MODIFY COLUMN status VARCHAR(100) NOT NULL DEFAULT 'registered';
ALTER TABLE shipments
  ADD COLUMN IF NOT EXISTS share_slug VARCHAR(40) NULL,
  ADD COLUMN IF NOT EXISTS shipment_type VARCHAR(50) NULL,
  ADD COLUMN IF NOT EXISTS courier_service VARCHAR(150) NULL,
  ADD COLUMN IF NOT EXISTS priority VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS internal_reference VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS sender_company VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS sender_email VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS sender_phone VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS sender_address VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS sender_state VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS sender_postal_code VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS recipient_company VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS recipient_email VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS recipient_phone VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS recipient_address VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS recipient_unit VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS recipient_state VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS recipient_postal_code VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS package_category VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS package_count INT NULL,
  ADD COLUMN IF NOT EXISTS weight_unit VARCHAR(10) NULL,
  ADD COLUMN IF NOT EXISTS dim_length VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS dim_width VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS dim_height VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS dimension_unit VARCHAR(10) NULL,
  ADD COLUMN IF NOT EXISTS shipment_value VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS currency VARCHAR(10) NULL,
  ADD COLUMN IF NOT EXISTS special_handling TEXT NULL,
  ADD COLUMN IF NOT EXISTS delivery_instructions TEXT NULL,
  ADD COLUMN IF NOT EXISTS pickup_date VARCHAR(50) NULL,
  ADD COLUMN IF NOT EXISTS dispatch_date VARCHAR(50) NULL,
  ADD COLUMN IF NOT EXISTS estimated_delivery_window VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS actual_delivery_date VARCHAR(50) NULL,
  ADD COLUMN IF NOT EXISTS actual_delivery_time VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS delivery_location VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS delivered_to_name VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS public_tracking_enabled INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS customer_info_visible INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS show_package_description INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS is_archived INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS created_by VARCHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS created_by_name VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS assigned_admin_id VARCHAR(36) NULL;

CREATE UNIQUE INDEX IF NOT EXISTS shipments_share_slug_unique ON shipments (share_slug);
CREATE UNIQUE INDEX IF NOT EXISTS uq_shipments_courier_tracking ON shipments (courier_id, courier_tracking_number);
CREATE INDEX IF NOT EXISTS idx_shipments_tracking_number ON shipments (courier_tracking_number);
CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments (status);
CREATE INDEX IF NOT EXISTS idx_shipments_created_at ON shipments (created_at);
CREATE INDEX IF NOT EXISTS idx_shipments_courier ON shipments (courier_id);
CREATE INDEX IF NOT EXISTS idx_shipments_customer ON shipments (customer_id);
CREATE INDEX IF NOT EXISTS idx_shipments_assigned ON shipments (assigned_admin_id);

-- ── Tracking events ──────────────────────────────────────────────────────────
ALTER TABLE tracking_events
  ADD COLUMN IF NOT EXISTS title VARCHAR(255) NULL AFTER shipment_id,
  ADD COLUMN IF NOT EXISTS facility VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS city VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS state_region VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS country VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS event_date VARCHAR(10) NULL,
  ADD COLUMN IF NOT EXISTS event_clock VARCHAR(5) NULL,
  ADD COLUMN IF NOT EXISTS time_zone VARCHAR(64) NULL,
  ADD COLUMN IF NOT EXISTS created_by VARCHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS created_by_name VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
CREATE INDEX IF NOT EXISTS idx_events_shipment_time ON tracking_events (shipment_id, event_time);

-- ── Notification logs ────────────────────────────────────────────────────────
ALTER TABLE notification_logs
  ADD COLUMN IF NOT EXISTS notification_type VARCHAR(50) NULL,
  ADD COLUMN IF NOT EXISTS subject VARCHAR(500) NULL,
  ADD COLUMN IF NOT EXISTS message TEXT NULL,
  ADD COLUMN IF NOT EXISTS tracking_url VARCHAR(500) NULL;

-- ── Audit logs ───────────────────────────────────────────────────────────────
ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS category VARCHAR(50) NULL,
  ADD COLUMN IF NOT EXISTS previous_value TEXT NULL,
  ADD COLUMN IF NOT EXISTS new_value TEXT NULL;

-- Audit logs are append-only: block UPDATE and DELETE at the database level.
DROP TRIGGER IF EXISTS audit_logs_no_update;
DROP TRIGGER IF EXISTS audit_logs_no_delete;
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs FOR EACH ROW
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only';
CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs FOR EACH ROW
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only';

-- ── Custom statuses ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS custom_statuses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  `key` VARCHAR(80) NOT NULL UNIQUE,
  label VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  kind VARCHAR(20) NOT NULL DEFAULT 'active',
  is_active INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
);
