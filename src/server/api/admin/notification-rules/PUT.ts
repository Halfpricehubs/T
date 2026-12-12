/**
 * PUT /api/admin/notification-rules
 * Upserts one or more notification rules.
 * Body: { rules: Array<{ status, enabled, customSubject?, customBodyNote?, recipientMode? }> }
 */
import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { notificationRules } from '@/server/db/schema';
import { NOTIFIABLE_STATUSES } from '@/server/lib/notification-templates';
import { writeAudit } from '@/server/lib/audit';

const VALID_STATUSES = new Set(NOTIFIABLE_STATUSES.map((s) => s.value));
const VALID_MODES = new Set(['recipient', 'sender', 'both']);

interface RuleInput {
  status: string;
  enabled: boolean;
  customSubject?: string;
  customBodyNote?: string;
  recipientMode?: string;
}

export default async function handler(req: Request, res: Response) {
  try {
    const { rules } = req.body as { rules?: RuleInput[] };

    if (!Array.isArray(rules) || rules.length === 0) {
      res.status(400).json({ error: 'rules array required' });
      return;
    }

    const valid = rules.filter((r) => VALID_STATUSES.has(r.status));
    if (valid.length === 0) {
      res.status(400).json({ error: 'No valid status values in rules' });
      return;
    }

    for (const rule of valid) {
      await db
        .insert(notificationRules)
        .values({
          status: rule.status,
          enabled: Boolean(rule.enabled),
          customSubject: rule.customSubject?.trim() || null,
          customBodyNote: rule.customBodyNote?.trim() || null,
          recipientMode: VALID_MODES.has(rule.recipientMode ?? '') ? rule.recipientMode! : 'recipient',
        })
        .onDuplicateKeyUpdate({
          set: {
            enabled: Boolean(rule.enabled),
            customSubject: rule.customSubject?.trim() || null,
            customBodyNote: rule.customBodyNote?.trim() || null,
            recipientMode: VALID_MODES.has(rule.recipientMode ?? '') ? rule.recipientMode! : 'recipient',
          },
        });
    }

    await writeAudit({
      req,
      action: 'notification_rules.update',
      entity: 'notification_rules',
      detail: `Updated ${valid.length} rule(s): ${valid.map((r) => r.status).join(', ')}`,
    });

    res.json({ ok: true, updated: valid.map((r) => r.status) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save notification rules', message: String(err) });
  }
}
