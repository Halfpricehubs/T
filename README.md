# TRANSVORA

TRANSVORA is an independent shipment-management and multi-carrier tracking platform. Administrators select the carrier and manually record shipment events; the application does not claim to receive live carrier scans or synchronize with carrier APIs.

## Stack

- React, TypeScript and Vite
- Express server with server-side rendering
- Better Auth administrator authentication
- Drizzle ORM with MySQL
- Resend for transactional email

## Railway deployment

The Railway application service uses the repository's `main` branch and the following configuration:

- Build: `npm run build`
- Pre-deploy: `npm run db:migrate`
- Start: `npm run start`
- Health check: `/api/health`

Add the following variables to the Railway application service:

- `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE` (reference the matching variables from the Railway MySQL service)
- `BETTER_AUTH_SECRET` (unique, strong secret)
- `APP_URL` and `BETTER_AUTH_TRUSTED_ORIGINS` (the public application origin)
- `RESEND_API_KEY` and `RESEND_FROM_EMAIL` (optional until a sender address on a verified Resend domain is selected)

The database migration creates the current application schema on first deployment. It is idempotent and records its completion in `_transvora_migrations`.

## First administrator

After the application is deployed and the database migration succeeds, visit `/admin/setup` and create the first administrator account. The first account becomes the Super Administrator. Public administrator sign-up is disabled after setup has completed.

## Business rules

- Shipment and tracking information is entered and maintained by administrators.
- No automatic carrier scans, fabricated tracking events, or carrier API synchronization are performed.
- Public tracking pages must not expose private customer contact details or internal notes.
- Carrier names and marks identify the selected carrier only; TRANSVORA remains an independent platform.

## Local development

Requires Node.js 22.22.0 or later.

```bash
npm ci
npm run dev
```

Useful checks:

```bash
npm run type-check
npm run lint
npm test
npm run build
```
