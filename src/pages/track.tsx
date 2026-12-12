import { useEffect, useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { useNavigate, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { Search } from 'lucide-react';
import { track } from 'virtual:content';
import { CourierMark } from '@/components/CourierMark';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

interface CarrierOption { courierId: number | null; courierName: string; courierLogo: string | null }

export default function TrackPage() {
  const [searchParams] = useSearchParams();
  const [input, setInput] = useState(searchParams.get('ref') ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [options, setOptions] = useState<CarrierOption[] | null>(null);
  const [notice, setNotice] = useState<string>(track.transparencyNotice);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/site-settings').then((r) => r.json()).then((d: { transparencyNotice?: string }) => { if (d.transparencyNotice) setNotice(d.transparencyNotice); }).catch(() => undefined);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ref = input.trim();
    if (!ref) return;
    setError('');
    setOptions(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/track?ref=${encodeURIComponent(ref)}`);
      const data = (await res.json().catch(() => ({}))) as { error?: string; ambiguous?: boolean; options?: CarrierOption[]; shipment?: { transvRef: string } };
      if (res.status === 429 || res.status === 503 || res.status === 404) {
        setError(data.error ?? "We couldn't find a shipment matching the tracking number provided. Please verify the number and try again.");
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error('Server error');
      if (data.ambiguous && data.options) {
        // The same number exists for several carriers: let the customer choose
        setOptions(data.options);
        setLoading(false);
        return;
      }
      navigate(`/track/${encodeURIComponent(data.shipment?.transvRef ?? ref.toUpperCase())}`);
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>Track Shipment — TRANSVORA</title>
        <meta name="description" content="Track your shipment with TRANSVORA. Enter your TRANSVORA reference or original courier tracking number for real-time updates." />
        <meta property="og:title" content="Track Shipment — TRANSVORA" />
        <meta property="og:description" content="Real-time shipment tracking across 18+ global carriers." />
        <meta property="og:type" content="website" />
        <meta name="robots" content="noindex" />
      </Helmet>

      <main className="min-h-screen bg-muted pt-24 pb-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="visible"
            className="flex flex-col gap-8"
          >
            {/* Header */}
            <motion.div variants={fadeUp} className="text-center">
              <p className="text-xs font-semibold text-secondary tracking-widest uppercase mb-3">
                Shipment Tracking
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
                {track.heading}
              </h1>
              <p className="mt-3 text-muted-foreground">
                {track.subtext}
              </p>
            </motion.div>

            {/* Search form */}
            <motion.div variants={fadeUp} className="bg-background rounded-lg border border-border p-6 shadow-sm">
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <label htmlFor="track-input" className="text-sm font-semibold text-foreground">
                  {track.inputLabel}
                </label>
                <div className="flex gap-3">
                  <input
                    id="track-input"
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={track.inputPlaceholder}
                    className="flex-1 px-4 py-3 text-sm rounded border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="px-5 py-3 bg-secondary text-secondary-foreground text-sm font-semibold rounded hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading ? (
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                    ) : (
                      <Search size={16} />
                    )}
                    <span>{loading ? 'Searching…' : track.ctaLabel}</span>
                  </button>
                </div>
                {error && (
                  <p role="alert" className="text-sm text-destructive">{error}</p>
                )}
                {options && (
                  <div role="group" aria-label="Choose carrier" className="border border-border rounded-lg p-3">
                    <p className="text-sm font-medium mb-2">That number matches more than one carrier. Which one is yours?</p>
                    <div className="flex flex-col gap-2">
                      {options.map((o) => (
                        <button key={`${o.courierId}`} type="button" onClick={() => navigate(`/track/${encodeURIComponent(input.trim())}?carrier=${o.courierId ?? ''}`)}
                          className="flex items-center gap-3 px-3 py-2 border border-border rounded-lg hover:bg-muted text-left text-sm">
                          <CourierMark name={o.courierName} logo={o.courierLogo} size="sm" />{o.courierName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  {track.hint}
                </p>
              </form>
            </motion.div>

            {/* Transparency notice */}
            <motion.div variants={fadeUp} className="text-center">
              <p className="text-xs text-muted-foreground leading-relaxed max-w-md mx-auto">
                {notice}
              </p>
            </motion.div>
          </motion.div>
        </div>
      </main>
    </>
  );
}
