/** Validates a courier logo: an https URL, or a data: URI for PNG/JPEG/WebP (SVG is rejected: script risk). */
const MAX_LOGO_BYTES = 400 * 1024;

export function validateLogo(value: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value === undefined || value === null || String(value).trim() === '') return { ok: true, value: null };
  const v = String(value).trim();
  if (/^https:\/\/[^\s]+$/i.test(v) && v.length <= 2000) return { ok: true, value: v };
  const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(v);
  if (!m) return { ok: false, error: 'Logo must be an https:// image URL or an uploaded PNG, JPG or WebP file.' };
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > MAX_LOGO_BYTES) return { ok: false, error: 'Logo file is too large (max 400 KB).' };
  const isPng = buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpg = buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isWebp = buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP';
  const matches = (m[1] === 'image/png' && isPng) || (m[1] === 'image/jpeg' && isJpg) || (m[1] === 'image/webp' && isWebp);
  if (!matches) return { ok: false, error: 'The uploaded file is not a valid image.' };
  return { ok: true, value: v };
}
