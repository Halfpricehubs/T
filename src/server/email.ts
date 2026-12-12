/**
 * Transactional email adapter for Resend.
 * Configure RESEND_API_KEY and RESEND_FROM_EMAIL in the Railway app service.
 */
import { getSecret } from '#airo/secrets';

export type EmailAttachment = {
  filename: string;
  content: Buffer | Uint8Array;
  contentType?: string;
};

export type SendEmailInput = {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  subject: string;
  text?: string;
  html?: string;
  replyTo?: string;
  from?: string;
  fromName?: string;
  sameDomainFallback?: boolean;
  attachments?: EmailAttachment[];
};

export type SendEmailResult = { messageId: string };

type ResendResponse = { id?: string; message?: string; name?: string };

function toArray(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = getSecret('RESEND_API_KEY');
  const sender = input.from || getSecret('RESEND_FROM_EMAIL');
  if (!apiKey || typeof apiKey !== 'string') throw new Error('RESEND_API_KEY is not configured.');
  if (!sender || typeof sender !== 'string') throw new Error('RESEND_FROM_EMAIL is not configured with an address on a verified Resend domain.');
  if (!input.text && !input.html) throw new Error('Email requires text or html content.');

  const from = input.fromName ? `${input.fromName} <${sender}>` : sender;
  const payload: Record<string, unknown> = {
    from,
    to: toArray(input.to),
    subject: input.subject,
  };
  const cc = toArray(input.cc);
  const bcc = toArray(input.bcc);
  if (cc.length) payload.cc = cc;
  if (bcc.length) payload.bcc = bcc;
  if (input.text) payload.text = input.text;
  if (input.html) payload.html = input.html;
  if (input.replyTo) payload.reply_to = input.replyTo;
  if (input.attachments?.length) {
    payload.attachments = input.attachments.map((attachment) => ({
      filename: attachment.filename,
      content: Buffer.from(attachment.content).toString('base64'),
      ...(attachment.contentType ? { content_type: attachment.contentType } : {}),
    }));
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
  });

  let body: ResendResponse = {};
  try { body = await response.json() as ResendResponse; } catch { /* handled below */ }
  if (!response.ok || !body.id) {
    throw new Error(`Resend email failed (HTTP ${response.status}): ${body.message || body.name || 'No message ID returned'}`);
  }
  return { messageId: body.id };
}
