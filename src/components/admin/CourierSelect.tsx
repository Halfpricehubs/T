import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { CourierMark } from '@/components/CourierMark';

export interface CourierOption { id: number; name: string; code: string; logoUrl?: string | null; website?: string | null; isActive?: number }

/** Searchable courier dropdown showing logos and names (spec 4.1). */
export default function CourierSelect({ couriers, value, onChange, id }: { couriers: CourierOption[]; value: string; onChange: (id: string) => void; id?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const selected = couriers.find((c) => String(c.id) === value);

  useEffect(() => {
    function onDoc(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return couriers.filter((c) => !t || c.name.toLowerCase().includes(t) || c.code.toLowerCase().includes(t));
  }, [couriers, q]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button" id={id} aria-haspopup="listbox" aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm border border-input rounded-lg bg-background text-left focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected ? <><CourierMark name={selected.name} logo={selected.logoUrl} website={selected.website} size="sm" /><span className="truncate">{selected.name}</span></> : <span className="text-muted-foreground">Select a courier…</span>}
        </span>
        <ChevronDown size={15} className="shrink-0 text-muted-foreground" />
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full bg-card border border-border rounded-lg shadow-lg">
          <div className="p-2 border-b border-border relative">
            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search couriers…" aria-label="Search couriers"
              className="w-full pl-7 pr-2 py-1.5 text-sm border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
          <ul role="listbox" className="max-h-64 overflow-y-auto py-1">
            {list.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">No couriers match.</li>}
            {list.map((c) => (
              <li key={c.id} role="option" aria-selected={String(c.id) === value}>
                <button type="button" onClick={() => { onChange(String(c.id)); setOpen(false); setQ(''); }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted text-left">
                  <CourierMark name={c.name} logo={c.logoUrl} website={c.website} size="sm" />
                  <span className="flex-1 truncate">{c.name}</span>
                  {String(c.id) === value && <Check size={14} className="text-secondary" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
