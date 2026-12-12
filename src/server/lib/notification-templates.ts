/**
 * Email notification templates for TRANSVORA shipment status updates.
 * All user-supplied values are HTML-escaped before interpolation.
 */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface NotificationContext {
  recipientName: string;
  transvRef: string;
  status: string;
  statusLabel: string;
  description?: string;
  estimatedDelivery?: string;
  origin?: string;
  destination?: string;
  trackingUrl: string;
  /** Optional admin-authored note appended below the main body */
  customBodyNote?: string;
}

const STATUS_COLORS: Record<string, string> = {
  registered: '#6b7280',
  picked_up: '#0074D9',
  in_transit: '#3b82f6',
  out_for_delivery: '#f59e0b',
  delivered: '#22B14C',
  delayed: '#f59e0b',
  exception: '#ef4444',
  delivery_attempted: '#ef4444',
  customs_clearance_in_progress: '#6366f1',
  customs_documentation_required: '#ef4444',
  customs_hold: '#ef4444',
  customs_clearance_completed: '#22B14C',
  returned: '#6b7280',
};

const STATUS_ICONS: Record<string, string> = {
  registered: '📋',
  picked_up: '📦',
  in_transit: '🚚',
  out_for_delivery: '🏃',
  delivered: '✅',
  delayed: '⏳',
  exception: '⚠️',
  returned: '↩️',
};

export function buildNotificationEmail(ctx: NotificationContext): { subject: string; html: string; text: string } {
  const color = STATUS_COLORS[ctx.status] ?? '#001f3f';
  const icon = STATUS_ICONS[ctx.status] ?? '📦';
  const name = escapeHtml(ctx.recipientName);
  const ref = escapeHtml(ctx.transvRef);
  const label = escapeHtml(ctx.statusLabel);
  const desc = ctx.description ? escapeHtml(ctx.description) : '';
  const eta = ctx.estimatedDelivery ? escapeHtml(ctx.estimatedDelivery) : '';
  const origin = ctx.origin ? escapeHtml(ctx.origin) : '';
  const dest = ctx.destination ? escapeHtml(ctx.destination) : '';
  const trackUrl = ctx.trackingUrl; // validated https: URL, not user input
  // Logo must be an absolute URL in email; it is served from the same origin as the tracking link
  let logoSrc = '';
  try { logoSrc = `${new URL(trackUrl).origin}/transvora-logo-small.png`; } catch { /* fall back to text brand */ }

  const subject = `${icon} Shipment ${ctx.transvRef} — ${ctx.statusLabel}`;

  const colorBg = color + '1a';
  const colorBorder = color + '40';

  const note = ctx.customBodyNote ? escapeHtml(ctx.customBodyNote) : '';

  const descRow = desc
    ? `<tr><td style="padding:0 16px 12px;border-top:1px solid #e5e7eb;padding-top:12px;"><p style="margin:0;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.05em;">Description</p><p style="margin:4px 0 0;font-size:14px;color:#374151;">${desc}</p></td></tr>`
    : '';
  const routeRow = (origin || dest)
    ? `<tr><td style="padding:0 16px 12px;border-top:1px solid #e5e7eb;padding-top:12px;"><p style="margin:0;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.05em;">Route</p><p style="margin:4px 0 0;font-size:14px;color:#374151;">${origin || '—'} → ${dest || '—'}</p></td></tr>`
    : '';
  const etaRow = eta
    ? `<tr><td style="padding:0 16px 0;border-top:1px solid #e5e7eb;padding-top:12px;"><p style="margin:0;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.05em;">Estimated Delivery</p><p style="margin:4px 0 0;font-size:14px;color:#374151;">${eta}</p></td></tr>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Inter,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
        <tr>
          <td style="background:#001f3f;padding:24px 32px;">
            ${logoSrc ? `<img src="${escapeHtml(logoSrc)}" alt="TRANSVORA" width="170" style="display:block;width:170px;height:auto;background:#ffffff;border-radius:6px;padding:6px 10px;border:0;" />` : `<p style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">TRANSVORA</p>`}
            <p style="margin:4px 0 0;color:#93c5fd;font-size:12px;">Shipment Notification</p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px 0;">
            <table cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:${colorBg};border:1px solid ${colorBorder};border-radius:20px;padding:6px 14px;">
                  <span style="color:${color};font-size:13px;font-weight:600;">${icon} ${label}</span>
                </td>
              </tr>
            </table>
            <h1 style="margin:16px 0 4px;font-size:20px;font-weight:700;color:#111827;">Your shipment status has been updated</h1>
            <p style="margin:0;color:#6b7280;font-size:14px;">Hello ${name}, here is the latest update for your shipment.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;">
              <tr>
                <td style="padding:16px 16px 12px;">
                  <p style="margin:0;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.05em;">Tracking Reference</p>
                  <p style="margin:4px 0 0;font-size:16px;font-weight:700;color:#001f3f;font-family:monospace;">${ref}</p>
                </td>
              </tr>
              ${descRow}
              ${routeRow}
              ${etaRow}
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:0 32px 28px;">
            <a href="${trackUrl}" style="display:inline-block;background:#0074D9;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:8px;">Track Shipment →</a>
            ${note ? `<p style="margin:16px 0 0;font-size:13px;color:#374151;line-height:1.6;">${note}</p>` : ''}
          </td>
        </tr>
        <tr>
          <td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:16px 32px;">
            <p style="margin:0;font-size:12px;color:#9ca3af;">This notification was sent by TRANSVORA. Questions? Contact support@transvora.org</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const textLines = [
    'TRANSVORA — Shipment Notification',
    '',
    `Hello ${ctx.recipientName},`,
    '',
    `Your shipment ${ctx.transvRef} status: ${ctx.statusLabel}`,
    ctx.description ? `Description: ${ctx.description}` : '',
    (ctx.origin || ctx.destination) ? `Route: ${ctx.origin ?? '—'} → ${ctx.destination ?? '—'}` : '',
    ctx.estimatedDelivery ? `Estimated delivery: ${ctx.estimatedDelivery}` : '',
    '',
    `Track your shipment: ${ctx.trackingUrl}`,
    ctx.customBodyNote ? `\n${ctx.customBodyNote}` : '',
    '',
    'Questions? Contact support@transvora.org',
  ].filter((l) => l !== '');

  const text = textLines.join('\n');

  return { subject, html, text };
}

/** All statuses that can trigger a notification, with their display labels */
export const NOTIFIABLE_STATUSES: { value: string; label: string }[] = [
  { value: 'registered', label: 'Registered' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'customs_clearance_in_progress', label: 'Customs Clearance in Progress' },
  { value: 'customs_documentation_required', label: 'Customs Documentation Required' },
  { value: 'customs_clearance_completed', label: 'Customs Clearance Completed' },
  { value: 'customs_hold', label: 'Customs Hold' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivery_attempted', label: 'Delivery Attempted' },
  { value: 'delivered', label: 'Delivered' },
];

/** Fallback message when email is unavailable */
export function buildFallbackMessage(ctx: Pick<NotificationContext, 'recipientName' | 'transvRef' | 'statusLabel' | 'trackingUrl'>): string {
  return `Hello ${ctx.recipientName},\n\nYour shipment ${ctx.transvRef} status has been updated to: ${ctx.statusLabel}.\n\nTrack your shipment at: ${ctx.trackingUrl}\n\nQuestions? Contact support@transvora.org`;
}
