import { useEffect, useState } from 'react';

/** Displays an uploaded courier logo, or the courier website's brand favicon, with initials as a fallback. */
export function CourierMark({ name, logo, website, size = 'md' }: { name: string; logo?: string | null; website?: string | null; size?: 'sm' | 'md' | 'lg' }) {
  const box = size === 'sm' ? 'h-6 w-10 text-[9px]' : size === 'lg' ? 'h-12 w-24 text-sm' : 'h-8 w-14 text-[10px]';
  const imageClass = size === 'lg' ? 'h-12 max-w-[7rem]' : size === 'sm' ? 'h-6 max-w-[2.5rem]' : 'h-8 max-w-[3.5rem]';
  const [failed, setFailed] = useState(false);
  const initials = name.split(/\\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();

  useEffect(() => setFailed(false), [logo, website, name]);

  const domain = (() => {
    try { return website ? new URL(website).hostname : ''; } catch { return ''; }
  })();
  const imageSrc = logo || (domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128` : '');

  return (
    <span className={`${box} inline-flex shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-muted font-bold tracking-wide text-muted-foreground`}>
      {imageSrc && !failed ? (
        <img src={imageSrc} alt={`${name} logo`} loading="lazy" referrerPolicy="no-referrer"
          onError={() => setFailed(true)} className={`${imageClass} h-full w-full object-contain p-1`} />
      ) : initials}
    </span>
  );
}
