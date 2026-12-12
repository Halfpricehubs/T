/**
 * GET /api/admin/settings
 * Returns all site settings (defaults merged with saved values) as a key→value map.
 * Internal counters (ref_counter_*) are never exposed.
 */
import type { Request, Response } from 'express';
import { getSettings } from '@/server/lib/settings';

export default async function handler(_req: Request, res: Response) {
  try {
    const all = await getSettings();
    const map: Record<string, string> = {};
    for (const [k, v] of Object.entries(all)) if (!k.startsWith('ref_counter_')) map[k] = v;
    res.json({ settings: map });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch settings', message: String(err) });
  }
}
