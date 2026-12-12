-- Add extra fields to couriers table
ALTER TABLE couriers
  ADD COLUMN IF NOT EXISTS logo_url VARCHAR(500) NULL AFTER code,
  ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(100) NULL AFTER contact_email,
  ADD COLUMN IF NOT EXISTS notes TEXT NULL AFTER contact_phone;
