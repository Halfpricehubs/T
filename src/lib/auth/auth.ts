/**
 * BetterAuth server configuration for Railway and Airo deployments.
 */
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/server/db/client';
import { user, session, account, verification } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { sendEmail } from '@/server/email';
import { getSecret } from '#airo/secrets';

let _auth: ReturnType<typeof createAuth> | null = null;
let _setupAuth: ReturnType<typeof createAuth> | null = null;

export function getAuth(): ReturnType<typeof createAuth> {
  _auth ??= createAuth(false);
  return _auth;
}

/**
 * Internal-only instance used by the one-time setup endpoint. It is never
 * mounted as a public auth handler; regular authentication keeps sign-up off.
 */
export function getSetupAuth(): ReturnType<typeof createAuth> {
  _setupAuth ??= createAuth(true);
  return _setupAuth;
}

function getTrustedOrigins(): string[] {
  const configured = (process.env.BETTER_AUTH_TRUSTED_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const appUrl = process.env.APP_URL || process.env.PUBLIC_URL || process.env.VITE_PUBLIC_URL;
  if (appUrl) {
    try { configured.push(new URL(appUrl).origin); } catch { /* ignore invalid optional URL */ }
  }
  const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN;
  if (railwayDomain) configured.push(railwayDomain.startsWith('http') ? new URL(railwayDomain).origin : `https://${railwayDomain}`);
  return [...new Set(configured)];
}

function createAuth(allowSignUp = false) {
  const authSecret = getSecret('BETTER_AUTH_SECRET');
  if (!authSecret || typeof authSecret !== 'string') {
    throw new Error('BETTER_AUTH_SECRET is not set. Add a strong secret in the Railway service variables.');
  }

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: 'mysql',
      schema: { user, session, account, verification },
    }),
    secret: authSecret,
    session: {
      expiresIn: 60 * 60 * 8,
      updateAge: 60 * 60,
    },
    databaseHooks: {
      session: {
        create: {
          before: async (newSession: { userId: string }) => {
            // The private setup auth instance must be able to verify the first
            // account before it is promoted. This instance is never publicly mounted.
            if (allowSignUp) return { data: newSession };
            const [accountUser] = await db.select().from(user).where(eq(user.id, newSession.userId));
            if (!accountUser || !accountUser.isAdmin || accountUser.accountStatus !== 'active') return false;
            return { data: newSession };
          },
          after: async (newSession: { userId: string }) => {
            try { await db.update(user).set({ lastLogin: new Date() }).where(eq(user.id, newSession.userId)); } catch { /* non-fatal */ }
          },
        },
      },
    },
    user: {
      additionalFields: {
        isAdmin: { type: 'boolean', defaultValue: false, input: false, returned: true },
        role: { type: 'string', defaultValue: 'read_only', input: false, returned: true },
        accountStatus: { type: 'string', defaultValue: 'active', input: false, returned: true },
      },
    },
    trustedOrigins: (request?: Request) => {
      const allowed = getTrustedOrigins();
      const origin = request?.headers.get('origin');
      if (!origin) return allowed;
      try {
        const hostname = new URL(origin).hostname;
        if (hostname.endsWith('.airoapp.ai') || hostname.endsWith('.test-airoapp.ai') ||
            hostname === 'localhost' || hostname === '127.0.0.1') return [...allowed, origin];
        return allowed.includes(new URL(origin).origin) ? allowed : allowed;
      } catch {
        return allowed;
      }
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: !allowSignUp,
      minPasswordLength: 10,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user: accountUser, url }: { user: { email: string; name?: string | null }; url: string }) => {
        try {
          await sendEmail({
            to: accountUser.email,
            subject: 'Reset your TRANSVORA administrator password',
            text: `Hello ${accountUser.name ?? ''},\n\nUse the link below to choose a new password. It expires in 1 hour.\n\n${url}\n\nIf you did not request this, you can ignore this email.`,
          });
        } catch (error) {
          // Do not reveal whether an administrator account exists when email delivery fails.
          console.error('auth.reset_email_failed', error instanceof Error ? error.message : String(error));
        }
      },
    },
  });
}

export type Session = ReturnType<typeof getAuth>['$Infer']['Session'];
export type User = ReturnType<typeof getAuth>['$Infer']['Session']['user'];
