/**
 * Shows a carrier's logo if the administrator uploaded one; otherwise a neutral text mark.
 * (Carrier logos are trademarked: TRANSVORA ships no third-party logos itself.)
 */
export function CourierMark({ name, logo, size = 'md' }: { name: string; logo?: string | null; size?: 'sm' | 'md' | 'lg' }) {
  const box = size === 'sm' ? 'h-6 w-10 text-[9px]' : size === 'lg' ? 'h-12 w-24 text-sm' : 'h-8 w-14 text-[10px]';
  if (logo) {
    return (
      <img
        src={logo}
        alt={`${name} logo`}
        loading="lazy"
        referrerPolicy="no-referrer"
        className={`${size === 'lg' ? 'h-12 max-w-[7rem]' : size === 'sm' ? 'h-6 max-w-[2.5rem]' : 'h-8 max-w-[3.5rem]'} w-auto object-contain`}
      />
    );
  }
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
  return (
    <span aria-hidden="true" className={`${box} inline-flex items-center justify-center rounded border border-border bg-muted font-bold tracking-wide text-muted-foreground`}>
      {initials}
    </span>
  );
}
