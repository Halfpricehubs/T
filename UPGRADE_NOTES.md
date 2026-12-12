# TRANSVORA upgrade notes (full-specification pass)

## 1. Apply the database migration FIRST
Run `src/server/db/migrations/0004_transvora_full_spec.sql` against your database before deploying
(same `ADD COLUMN IF NOT EXISTS` style as 0003; safe to re-run). It:
- adds role / account status / last login to administrators and promotes existing admins to **Super Administrator**
- widens `shipments.status` to hold the full status library and adds all new shipment, event, audit and notification columns
- adds a unique index on (courier, original tracking number) and performance indexes
- adds the `custom_statuses` table
- makes `audit_logs` append-only (UPDATE/DELETE blocked by triggers)

If your database user cannot create triggers, remove the two `CREATE TRIGGER` statements; the app never updates or deletes audit rows anyway.
If your database is MySQL (not MariaDB) and rejects `ADD COLUMN IF NOT EXISTS`, run `npx drizzle-kit push` instead; `schema.ts` is the source of truth.

## 2. After deploying
- Open **Admin → Couriers** once: the 18 built-in couriers are created automatically (or use "Restore default couriers").
- Upload each carrier's officially permitted logo in Courier Management. No third-party logos are bundled (trademarks); a neutral text mark is shown until you do.
- Create further administrators (Account & Security) and assign roles.

## 3. Not verified here
The sandbox had no network, so dependencies could not be installed: the app was **not built or run**. What was checked:
syntax/type scan of the whole project, and executable checks of the pure logic (roles, validation, time zones, logo checks).
Run `npm install && npm run type-check && npm test && npm run build`, then walk through the manual checks in the reply.
