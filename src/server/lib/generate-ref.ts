import { db } from '@/server/db/client';
import { shipments, siteSettings } from '@/server/db/schema';
import { eq, like } from 'drizzle-orm';
import { getSettings } from '@/server/lib/settings';

/**
 * Generates a unique TRANSVORA reference (default format TVR-YYYY-000001).
 *
 * A persistent per-prefix/per-year counter (stored in site_settings and locked with SELECT ... FOR UPDATE
 * inside a transaction) guarantees a reference is NEVER reused, even if shipments are deleted or two
 * administrators create shipments at the same moment. The counter is seeded from the highest existing
 * reference so upgrades from the older count-based generator continue the sequence.
 */
export async function generateTransvRef(): Promise<string> {
  const settings = await getSettings();
  const prefix = (settings.tracking_prefix || 'TVR').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'TVR';
  const format = settings.tracking_format || '{PREFIX}-{YEAR}-{SEQ6}';
  const year = new Date().getFullYear();
  const counterKey = `ref_counter_${prefix}_${year}`;

  const build = (seq: number) =>
    format
      .replace('{PREFIX}', prefix)
      .replace('{YEAR}', String(year))
      .replace(/\{SEQ(\d)\}/, (_m, d: string) => String(seq).padStart(Number(d), '0'));

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.transaction(async (tx) => {
        const [row] = await tx.select().from(siteSettings).where(eq(siteSettings.key, counterKey)).for('update');
        let next: number;
        if (!row) {
          const existing = await tx
            .select({ ref: shipments.transvRef })
            .from(shipments)
            .where(like(shipments.transvRef, `${prefix}-${year}-%`));
          const max = existing.reduce((m, r) => {
            const n = parseInt(r.ref.split('-').pop() ?? '0', 10);
            return Number.isFinite(n) && n > m ? n : m;
          }, 0);
          next = max + 1;
          await tx.insert(siteSettings).values({ key: counterKey, value: String(next) });
        } else {
          next = (parseInt(row.value ?? '0', 10) || 0) + 1;
          await tx.update(siteSettings).set({ value: String(next) }).where(eq(siteSettings.key, counterKey));
        }
        return build(next);
      });
    } catch (err) {
      // Concurrent first-insert race on the counter row: retry
      if (attempt === 2) throw err;
    }
  }
  throw new Error('Could not generate a reference number');
}
