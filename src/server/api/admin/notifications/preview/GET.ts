/**
 * GET /api/admin/notifications/preview
 * Returns a rendered HTML preview of a notification email.
 * Query: ?status=&transvRef=&recipientName=
 */
import type { Request, Response } from 'express';
import {
  buildNotificationEmail,
  buildFallbackMessage,
  NOTIFIABLE_STATUSES,
} from '@/server/lib/notification-templates';

export default async function handler(req: Request, res: Response) {
  try {
    const {
      status = 'in_transit',
      transvRef = 'TVR-2026-000001',
      recipientName = 'John Smith',
    } = req.query as Record<string, string>;

    const validStatus = NOTIFIABLE_STATUSES.find((s) => s.value === status);
    if (!validStatus) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const ctx = {
      recipientName,
      transvRef,
      status,
      statusLabel: validStatus.label,
      description: 'Electronics — Laptop Computer',
      estimatedDelivery: 'Dec 15, 2026',
      origin: 'Lagos, Nigeria',
      destination: 'London, United Kingdom',
      trackingUrl: `${baseUrl}/track/${transvRef}`,
    };

    const { subject, html, text } = buildNotificationEmail(ctx);
    const fallback = buildFallbackMessage(ctx);

    res.json({ subject, html, text, fallback });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate preview', message: String(err) });
  }
}
