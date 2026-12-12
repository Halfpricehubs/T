/**
 * POST /api/admin/notifications/send
 * Manually send a status notification for a shipment.
 * Body: { shipmentRef: string; recipientEmail: string; recipientName: string; status: string }
 */
import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { notificationLogs } from '@/server/db/schema';
import { getAdmin } from '@/server/admin-guard';
import { loadShipmentForAdmin } from '@/server/lib/access';
import { writeAudit } from '@/server/lib/audit';
import { sendEmail } from '@/server/email';
import {
  buildNotificationEmail,
  buildFallbackMessage,
  NOTIFIABLE_STATUSES,
} from '@/server/lib/notification-templates';

type SendFailureKind =
  | 'gateway-unreachable'
  | 'gateway-rejected'
  | 'gateway-error'
  | 'no-message-id'
  | 'unknown';

function sendFailureKind(error: unknown): SendFailureKind {
  const message: string = error instanceof Error ? error.message : '';
  if (message.startsWith('email gateway unreachable')) return 'gateway-unreachable';
  if (message.startsWith('email send succeeded')) return 'no-message-id';
  if (message.startsWith('email send failed: refused')) return 'gateway-rejected';
  if (message.startsWith('email send failed: HTTP 5')) return 'gateway-error';
  if (message.startsWith('email send failed: non-JSON response')) return 'gateway-error';
  if (message.startsWith('email send failed:')) return 'gateway-rejected';
  if (message.startsWith('email send failed')) return 'gateway-error';
  return 'unknown';
}

export default async function handler(req: Request, res: Response) {
  try {
    const { shipmentRef, recipientEmail, recipientName, status } = req.body as Record<string, string>;

    if (!shipmentRef || !recipientEmail || !recipientName || !status) {
      res.status(400).json({ error: 'shipmentRef, recipientEmail, recipientName, and status are required.' });
      return;
    }

    const validStatus = NOTIFIABLE_STATUSES.find((s) => s.value === status);
    if (!validStatus) {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      res.status(400).json({ error: 'Recipient email address is not valid.' });
      return;
    }
    const shipment = await loadShipmentForAdmin(req, res, shipmentRef);
    if (!shipment) return;
    const admin = getAdmin(req);

    const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
    const baseUrl = `${proto}://${req.get('host')}`;
    const trackingUrl = `${baseUrl}/track/${shipment.shareSlug ?? shipmentRef}`;

    const ctx = {
      recipientName,
      transvRef: shipmentRef,
      status,
      statusLabel: validStatus.label,
      description: shipment.description ?? undefined,
      estimatedDelivery: shipment.estimatedDelivery ?? undefined,
      origin: shipment.senderCity
        ? `${shipment.senderCity}, ${shipment.senderCountry ?? ''}`.trim().replace(/,$/, '')
        : undefined,
      destination: shipment.recipientCity
        ? `${shipment.recipientCity}, ${shipment.recipientCountry ?? ''}`.trim().replace(/,$/, '')
        : undefined,
      trackingUrl,
    };

    const { subject, html, text } = buildNotificationEmail(ctx);
    const fallback = buildFallbackMessage(ctx);

    let messageId: string | null = null;
    let logStatus: 'sent' | 'failed' = 'sent';
    let failureReason: string | null = null;

    try {
      const result = await sendEmail({
        fromName: 'TRANSVORA',
        to: recipientEmail,
        subject,
        html,
        text,
      });
      messageId = result.messageId ?? null;
    } catch (err) {
      const kind = sendFailureKind(err);
      console.error('email.send.failed', { kind });
      logStatus = 'failed';
      failureReason = kind;
    }

    // Log the attempt
    await db.insert(notificationLogs).values({
      shipmentId: shipment.id,
      triggerStatus: status,
      recipientEmail,
      recipientName,
      status: logStatus,
      failureReason,
      messageId,
      notificationType: status,
      subject,
      message: text,
      trackingUrl,
      sentByAdminId: admin.id,
    });
    await writeAudit({ req, action: logStatus === 'sent' ? 'notification.sent' : 'notification.failed', category: 'notification', entity: 'shipment', entityId: shipmentRef, next: { status, recipientEmail } });

    if (logStatus === 'failed') {
      res.status(207).json({
        ok: false,
        sent: false,
        fallback,
        error: 'Email could not be delivered. Use the fallback message below.',
      });
      return;
    }

    res.json({ ok: true, sent: true, messageId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send notification', message: String(err) });
  }
}
