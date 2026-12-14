import type { Request, Response } from 'express';
import { getAdmin } from '@/server/admin-guard';
import { sendEmail } from '@/server/email';
import { writeAudit } from '@/server/lib/audit';

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
}

export default async function handler(req: Request, res: Response) {
  try {
    const admin = getAdmin(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const to = String(body.to ?? '').trim();
    const subject = String(body.subject ?? '').trim().slice(0, 500);
    const message = String(body.message ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || !subject || !message || message.length > 20000) {
      res.status(400).json({ error: 'Enter a valid recipient, subject and message (maximum 20,000 characters).' });
      return;
    }
    const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937;white-space:pre-wrap">${escapeHtml(message)}</div>`;
    const result = await sendEmail({ fromName: 'TRANSVORA', to, subject, text: message, html });
    await writeAudit({ req, action: 'email.custom_sent', category: 'notification', entity: 'email', entityId: to, next: { subject, messageId: result.messageId }, detail: `Sent by ${admin.email}` });
    res.json({ ok: true, messageId: result.messageId });
  } catch (error) {
    console.error('[admin] custom email failed', error);
    res.status(500).json({ error: 'Email could not be sent. Check the Resend configuration and try again.' });
  }
}
