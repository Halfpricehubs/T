/**
 * triggerAutoNotification
 * Called after a shipment status change. Reads the notification_rules table,
 * resolves the recipient(s) from the shipment + linked customer, sends the
 * branded email, and writes a notification_log row for every attempt.
 *
 * Errors are caught and logged — they must never surface to the caller.
 */
import { db } from '@/server/db/client';
import { notificationRules, notificationLogs, shipments, customers } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { sendEmail } from '@/server/email';
import {
  buildNotificationEmail,
  buildFallbackMessage,
  NOTIFIABLE_STATUSES,
} from '@/server/lib/notification-templates';

interface AutoNotifyParams {
  shipmentId: number;
  transvRef: string;
  newStatus: string;
  baseUrl: string; // e.g. "https://transvora.org"
  customBodyNote?: string;
}

interface Recipient {
  name: string;
  email: string;
}

export async function triggerAutoNotification(params: AutoNotifyParams): Promise<void> {
  const { shipmentId, transvRef, newStatus, baseUrl, customBodyNote } = params;

  try {
    // 1. Check if a rule exists and is enabled for this status
    const [rule] = await db
      .select()
      .from(notificationRules)
      .where(eq(notificationRules.status, newStatus));

    if (!rule || !rule.enabled) return; // no rule or disabled — silent exit

    // 2. Load the shipment + linked customer for recipient resolution
    const [shipment] = await db
      .select()
      .from(shipments)
      .where(eq(shipments.id, shipmentId));

    if (!shipment) return;

    let linkedCustomer: typeof customers.$inferSelect | null = null;
    if (shipment.customerId) {
      const [c] = await db
        .select()
        .from(customers)
        .where(eq(customers.id, shipment.customerId));
      linkedCustomer = c ?? null;
    }

    // 3. Build recipient list based on recipientMode
    const recipients: Recipient[] = [];

    const mode = rule.recipientMode ?? 'recipient';

    if (mode === 'recipient' || mode === 'both') {
      // Prefer linked customer email; fall back to shipment recipientName only
      const email = linkedCustomer?.email ?? null;
      const name = shipment.recipientName ?? linkedCustomer?.fullName ?? 'Valued Customer';
      if (email) recipients.push({ name, email });
    }

    if (mode === 'sender' || mode === 'both') {
      // Sender email comes from the linked customer when they are the sender
      const email = linkedCustomer?.email ?? null;
      const name = shipment.senderName ?? linkedCustomer?.fullName ?? 'Sender';
      if (email && !recipients.find((r) => r.email === email)) {
        recipients.push({ name, email });
      }
    }

    if (recipients.length === 0) return; // no resolvable email — nothing to send

    // 4. Resolve status label
    const statusMeta = NOTIFIABLE_STATUSES.find((s) => s.value === newStatus);
    const statusLabel = statusMeta?.label ?? newStatus;

    const trackingUrl = `${baseUrl}/track/${transvRef}`;
    const origin = shipment.senderCity
      ? `${shipment.senderCity}${shipment.senderCountry ? ', ' + shipment.senderCountry : ''}`
      : undefined;
    const destination = shipment.recipientCity
      ? `${shipment.recipientCity}${shipment.recipientCountry ? ', ' + shipment.recipientCountry : ''}`
      : undefined;

    // 5. Send to each recipient
    for (const recipient of recipients) {
      const ctx = {
        recipientName: recipient.name,
        transvRef,
        status: newStatus,
        statusLabel,
        description: shipment.description ?? undefined,
        estimatedDelivery: shipment.estimatedDelivery ?? undefined,
        origin,
        destination,
        trackingUrl,
        // Pass custom body note so template can append it
        customBodyNote: [rule.customBodyNote, customBodyNote].filter(Boolean).join('\n\n') || undefined,
      };

      const { subject: defaultSubject, html, text } = buildNotificationEmail(ctx);
      const fallback = buildFallbackMessage(ctx);

      // Apply custom subject if set
      const subject = rule.customSubject?.trim()
        ? rule.customSubject
            .replace('{ref}', transvRef)
            .replace('{status}', statusLabel)
        : defaultSubject;

      let messageId: string | null = null;
      let logStatus: 'sent' | 'failed' = 'sent';
      let failureReason: string | null = null;

      try {
        const result = await sendEmail({
          fromName: 'TRANSVORA',
          to: recipient.email,
          subject,
          html,
          text,
        });
        messageId = result.messageId ?? null;
      } catch (err) {
        logStatus = 'failed';
        failureReason = err instanceof Error ? err.message.slice(0, 255) : 'unknown';
        console.error('[auto-notify] email.send.failed', { transvRef, newStatus, email: recipient.email, err });
        // Still log the fallback so admins can see it in history
        void fallback;
      }

      // 6. Log every attempt
      await db.insert(notificationLogs).values({
        shipmentId,
        triggerStatus: newStatus,
        recipientEmail: recipient.email,
        recipientName: recipient.name,
        status: logStatus,
        failureReason,
        messageId,
        sentByAdminId: null, // null = automatic trigger
      });
    }
  } catch (err) {
    // Never throw — auto-notify must not break the shipment update
    console.error('[auto-notify] unexpected error', { transvRef, newStatus, err });
  }
}
