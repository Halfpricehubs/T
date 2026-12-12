/**
 * BetterAuth Server Configuration
 *
 * Supports both Email/Password and OAuth authentication.
 * Enable/disable methods by uncommenting the relevant sections.
 *
 * Secrets (via getSecret from #airo/secrets):
 * - BETTER_AUTH_SECRET: Session encryption key (auto-generated during install)
 * - OAuth credentials (GOOGLE_CLIENT_ID, etc.) for social login
 *
 * CORS/Trusted Origins:
 * - Only trusts origins matching the server's hostname
 */

import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

import { db } from '@/server/db/client';
import { user, session, account, verification } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { sendEmail } from '@/server/email';
import { getSecret } from '#airo/secrets';

// Lazy singleton — betterAuth() must NOT run at module init time.
//
// The BETTER_AUTH_SECRET is loaded from the alloc config at runtime, so the
// auth instance must be constructed after the secrets are available (i.e. on
// the first HTTP request, not at import time).
//
// Pattern mirrors how db/client.ts defers the actual MySQL connection — the
// pool object is safe to create at init, but anything that reads schema state
// or secrets must be deferred to request time.
// Typed from createAuth's real config so Session and User include additionalFields (isAdmin).
let _auth: ReturnType<typeof createAuth> | null = null;

export function getAuth(): ReturnType<typeof createAuth> {
  _auth ??= createAuth();
  return _auth;
}

function createAuth() {
  const authSecret = getSecret('BETTER_AUTH_SECRET');
  if (!authSecret || typeof authSecret !== 'string') {
    throw new Error('BETTER_AUTH_SECRET is not set or invalid — run requestSecrets() first');
  }

  if (!db) {
    throw new Error('Database not configured. Install the database skill first, then configure auth.');
  }

  return betterAuth({
    // Schema passed explicitly — avoids BetterAuth's runtime schema inference.
    database: drizzleAdapter(db, {
      provider: 'mysql',
      schema: { user, session, account, verification },
    }),

    secret: authSecret,

    // Session management: 8h absolute lifetime, refreshed at most hourly. "Remember me" (the
    // rememberMe flag on sign-in) keeps the session across browser restarts; without it the
    // cookie is a browser-session cookie.
    session: {
      expiresIn: 60 * 60 * 8,
      updateAge: 60 * 60,
    },

    databaseHooks: {
      session: {
        create: {
          // Refuse to start a session for disabled or non-administrator accounts
          before: async (newSession: { userId: string }) => {
            const [u] = await db.select().from(user).where(eq(user.id, newSession.userId));
            if (!u || !u.isAdmin || u.accountStatus !== 'active') return false;
            return { data: newSession };
          },
          after: async (newSession: { userId: string }) => {
            try { await db.update(user).set({ lastLogin: new Date() }).where(eq(user.id, newSession.userId)); } catch { /* non-fatal */ }
          },
        },
      },
    },

    // Protect admin status field from user input
    user: {
      additionalFields: {
        isAdmin: {
          type: 'boolean',
          defaultValue: false,
          input: false,  // Prevent clients from writing this field
          returned: true,
        },
        role: {
          type: 'string',
          defaultValue: 'read_only',
          input: false,  // Roles are only ever set server-side by a Super Administrator
          returned: true,
        },
        accountStatus: {
          type: 'string',
          defaultValue: 'active',
          input: false,
          returned: true,
        },
      },
    },

    // CORS: Trusts .airoapp.ai subdomains and localhost by default.
    // If your app has a custom domain, add it here or set BETTER_AUTH_TRUSTED_ORIGINS.
    trustedOrigins: (request?: Request) => {
      if (!request) return [];

      const origin = request.headers.get('origin');
      if (!origin) return [];

      try {
        const originUrl = new URL(origin);
        const hostname = originUrl.hostname;

        // Trust all airoapp.ai subdomains
        if (hostname.endsWith('.airoapp.ai') || hostname.endsWith('.test-airoapp.ai')) {
          return [origin];
        }

        // Trust localhost for development
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
          return [origin];
        }

        return [];
      } catch {
        return [];
      }
    },

    // In preview mode the site runs in an iframe embedded by the builder on a different
    // origin, so cookies need SameSite=None + Secure + Partitioned (CHIPS) for cross-site
    // access. In publish mode (standalone) we use the safer SameSite=Lax default.
    ...(process.env.AIRO_PREVIEW === 'true' && {
      advanced: {
        defaultCookieAttributes: {
          sameSite: 'none' as const,
          secure: true,
          partitioned: true,
        },
      },
    }),

    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 10,
      resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
      // Password reset email. If the email gateway is unavailable the failure is logged and the
      // request still returns success so account existence is never revealed.
      sendResetPassword: async ({ user: u, url }: { user: { email: string; name?: string | null }; url: string }) => {
        try {
          await sendEmail({
            to: u.email,
            subject: 'Reset your TRANSVORA administrator password',
            text: `Hello ${u.name ?? ''},\n\nUse the link below to choose a new password. It expires in 1 hour.\n\n${url}\n\nIf you did not request this, you can ignore this email.`,
          });
        } catch (err) {
          console.error(JSON.stringify({ event: 'auth.reset_email_failed', error: String(err) }));
        }
      },
    },

    // socialProviders: {
    //   google: {
    //     clientId: getSecret('GOOGLE_CLIENT_ID') as string,
    //     clientSecret: getSecret('GOOGLE_CLIENT_SECRET') as string,
    //   },
    //   github: {
    //     clientId: getSecret('GITHUB_CLIENT_ID') as string,
    //     clientSecret: getSecret('GITHUB_CLIENT_SECRET') as string,
    //   },
    // },
  });
}

export type Session = ReturnType<typeof getAuth>['$Infer']['Session'];
export type User = ReturnType<typeof getAuth>['$Infer']['Session']['user'];
