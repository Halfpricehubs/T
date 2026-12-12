import { zonedToUtc, isValidTimeZone } from '@/server/lib/time';
import { SELECTABLE_STATUSES } from '@/lib/shipment-status';

type Dict = Record<string, unknown>;

export interface ParsedEvent { values: Dict; errors: string[] }

const STR: Record<string, number> = { title: 255, description: 5000, facility: 255, city: 100, stateRegion: 100, country: 100, timeZone: 64 };

/** Validate/normalise a tracking-event body. `partial` = PUT (only provided fields). */
export function parseEventBody(body: Dict, opts: { partial: boolean; extraStatuses: string[]; defaultTimeZone: string; existing?: { eventDate: string | null; eventClock: string | null; timeZone: string | null; eventTime: Date } }): ParsedEvent {
  const values: Dict = {};
  const errors: string[] = [];
  const has = (k: string) => body[k] !== undefined;

  for (const [k, max] of Object.entries(STR)) {
    if (!has(k)) continue;
    const s = String(body[k] ?? '').trim();
    if (s.length > max) errors.push(`${k} is too long (max ${max} characters).`);
    values[k] = s === '' ? null : s;
  }
  if (has('status')) {
    const s = String(body.status);
    if (![...SELECTABLE_STATUSES, 'update', 'internal_note', ...opts.extraStatuses].includes(s)) errors.push('Unknown event status.');
    values.status = s;
  }
  if (has('isPublic')) values.isPublic = body.isPublic === false || body.isPublic === 0 || body.isPublic === '0' || body.isPublic === 'false' ? 0 : 1;

  if (!opts.partial) {
    if (!values.title) errors.push('Event title is required.');
    if (!values.description) errors.push('Event description is required.');
    if (!values.status) values.status = 'update';
  } else {
    if (has('title') && !values.title) errors.push('Event title cannot be empty.');
    if (has('description') && !values.description) errors.push('Event description cannot be empty.');
  }

  // Date / time / zone → absolute instant used for ordering
  const touchesTime = has('eventDate') || has('eventClock') || has('timeZone') || !opts.partial;
  if (touchesTime) {
    const date = String(body.eventDate ?? opts.existing?.eventDate ?? '').trim();
    const clock = String(body.eventClock ?? opts.existing?.eventClock ?? '').trim() || '00:00';
    const tz = String(values.timeZone ?? body.timeZone ?? opts.existing?.timeZone ?? opts.defaultTimeZone ?? 'UTC');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push('Event date is required (YYYY-MM-DD).');
    else if (!/^\d{2}:\d{2}$/.test(clock)) errors.push('Event time must be in HH:MM format.');
    else if (!isValidTimeZone(tz)) errors.push('Unknown time zone. Use an IANA zone such as America/New_York or UTC.');
    else {
      const at = zonedToUtc(date, clock, tz);
      if (!at || Number.isNaN(at.getTime())) errors.push('Event date/time is not valid.');
      else {
        values.eventTime = at;
        values.eventDate = date;
        values.eventClock = clock;
        values.timeZone = tz;
      }
    }
  }
  // Keep the legacy combined location column populated for display fallbacks
  if (has('facility') || has('city') || has('stateRegion') || has('country')) {
    values.location = [values.facility, values.city, values.stateRegion, values.country].filter(Boolean).join(', ') || null;
  }
  return { values, errors };
}
