import { useState, useRef, useEffect } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router';
import { home } from 'virtual:content';
import HomepageSameAsJsonLd from '@/components/HomepageSameAsJsonLd';
import { CourierMark } from '@/components/CourierMark';
import { ContentListContext } from '@airo/content';

const publicSiteUrl = import.meta.env.VITE_PUBLIC_URL || 'https://transvora-app-production.up.railway.app';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' as const } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.6, ease: 'easeOut' as const } },
};

export default function HomePage() {
  const [trackingInput, setTrackingInput] = useState('');
  // Active couriers come from the database so admin changes (add / deactivate / logo) show up here
  const [liveCouriers, setLiveCouriers] = useState<{ id: number; name: string; logoUrl: string | null }[] | null>(null);
  useEffect(() => {
    fetch('/api/couriers').then((r) => r.json()).then((d: { couriers?: { id: number; name: string; logoUrl: string | null }[] }) => { if (d.couriers?.length) setLiveCouriers(d.couriers); }).catch(() => undefined);
  }, []);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const tickerRef = useRef<HTMLDivElement>(null);

  function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    if (!trackingInput.trim()) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      navigate(`/track?ref=${encodeURIComponent(trackingInput.trim())}`);
    }, 900);
  }

  const tickerContent = home.ticker.items.join('   ·   ');

  return (
    <>
      <HomepageSameAsJsonLd />
      <Helmet>
        <title>TRANSVORA — Track Your Shipment With Confidence</title>
        <meta name="description" content="TRANSVORA is an independent multi-carrier logistics and shipment tracking platform. Track shipments across multiple carriers with manually maintained updates." />
        <meta property="og:title" content="TRANSVORA — Track Your Shipment With Confidence" />
        <meta property="og:description" content="Independent multi-carrier logistics and shipment tracking platform with manually maintained shipment updates." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={publicSiteUrl} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="TRANSVORA — Track Your Shipment With Confidence" />
        <meta name="twitter:description" content="Independent multi-carrier logistics and shipment tracking platform." />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "TRANSVORA",
          "url": publicSiteUrl,
          "description": "Independent multi-carrier logistics and shipment tracking platform."
        }).replace(/</g, '\u003c')}</script>
      </Helmet>

      <main>
        {/* ── HERO ── */}
        <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden pt-20">
          {/* Background image */}
          <img
            src="/airo-assets/images/pages/home/hero"
            alt="Aerial view of shipping containers at port"
            className="absolute inset-0 w-full h-full object-cover"
            loading="eager"
            fetchPriority="high"
            width={1920}
            height={1080}
          />
          {/* Navy overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-primary/90 via-primary/80 to-primary/70 pointer-events-none" />

          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <motion.div
              variants={stagger}
              initial="hidden"
              animate="visible"
              className="flex flex-col items-center gap-6"
            >
              <motion.p
                variants={fadeUp}
                className="text-xs font-semibold text-secondary tracking-widest uppercase"
              >
                Independent Shipment Tracking Platform
              </motion.p>
              <motion.h1
                variants={fadeUp}
                className="text-4xl sm:text-5xl lg:text-6xl font-bold text-primary-foreground leading-tight"
              >
                {home.hero.headline}
              </motion.h1>
              <motion.p
                variants={fadeUp}
                className="text-base sm:text-lg text-primary-foreground/75 max-w-2xl leading-relaxed"
              >
                {home.hero.subtext}
              </motion.p>

              {/* Tracking form */}
              <motion.form
                variants={fadeUp}
                onSubmit={handleTrack}
                className="w-full max-w-2xl mt-2"
              >
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    placeholder={home.hero.inputPlaceholder}
                    aria-label={home.hero.inputLabel}
                    className="flex-1 px-5 py-4 text-base rounded bg-white/95 text-foreground placeholder:text-muted-foreground border-0 outline-none focus:ring-2 focus:ring-secondary"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-8 py-4 text-base font-semibold bg-secondary text-secondary-foreground rounded hover:opacity-90 active:scale-95 transition-all duration-150 disabled:opacity-70 whitespace-nowrap"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                        Searching…
                      </span>
                    ) : home.hero.ctaLabel}
                  </button>
                </div>
                <p className="mt-3 text-xs text-primary-foreground/50 text-left sm:text-center">
                  {home.hero.hint}
                </p>
              </motion.form>
            </motion.div>
          </div>
        </section>

        {/* ── TICKER STRIP ── */}
        <div className="bg-primary border-t border-primary-foreground/10 overflow-hidden relative">
          <div className="flex items-center">
            <div className="flex-1 overflow-hidden py-2.5">
              <div
                ref={tickerRef}
                className="flex whitespace-nowrap"
                style={{ animation: 'ticker 40s linear infinite' }}
              >
                <span className="text-xs text-primary-foreground/60 px-8">{tickerContent}</span>
                <span className="text-xs text-primary-foreground/60 px-8" aria-hidden="true">{tickerContent}</span>
              </div>
            </div>
            <div className="shrink-0 px-4 py-2.5 border-l border-primary-foreground/10 bg-primary">
              <span className="text-xs text-primary-foreground/35 italic">{home.ticker.label}</span>
            </div>
          </div>
          <style>{
            `@keyframes ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }`
          }</style>
        </div>

        {/* ── SUPPORTED CARRIERS ── */}
        <motion.section
          variants={fadeIn}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="py-20 bg-background"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground">{home.carriers.title}</h2>
              <div className="mt-3 w-12 h-0.5 bg-secondary mx-auto" />
            </div>
            <ContentListContext field="home.carriers.items">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {(liveCouriers ?? home.carriers.items.map((c) => ({ id: c.id as unknown as number, name: c.name, logoUrl: null as string | null }))).map((carrier) => (
                  <div
                    key={carrier.id}
                    className="flex flex-col items-center justify-center gap-1.5 px-3 py-2.5 rounded border border-border bg-muted text-center"
                  >
                    {carrier.logoUrl && <CourierMark name={carrier.name} logo={carrier.logoUrl} size="md" />}
                    <span className="text-xs font-semibold text-foreground/70">{carrier.name}</span>
                  </div>
                ))}
              </div>
            </ContentListContext>
            <p className="mt-8 text-xs text-muted-foreground text-center max-w-2xl mx-auto leading-relaxed">
              {home.carriers.disclaimer}
            </p>
          </div>
        </motion.section>

        {/* ── SERVICES ── */}
        <motion.section
          variants={fadeIn}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="py-20 bg-muted"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground">{home.services.title}</h2>
              <div className="mt-3 w-12 h-0.5 bg-secondary mx-auto" />
              <p className="mt-4 text-muted-foreground max-w-xl mx-auto">{home.services.subtitle}</p>
            </div>
            <ContentListContext field="home.services.items">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {home.services.items.map((service) => (
                  <div
                    key={service.id}
                    className="bg-background border-l-4 border-primary p-6 rounded-r"
                  >
                    <h3 className="text-base font-bold text-foreground mb-2">{service.name}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{service.description}</p>
                  </div>
                ))}
              </div>
            </ContentListContext>
          </div>
        </motion.section>

        {/* ── HOW IT WORKS ── */}
        <motion.section
          variants={fadeIn}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="py-20 bg-background"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-14">
              <h2 className="text-3xl font-bold text-foreground">{home.howItWorks.title}</h2>
              <div className="mt-3 w-12 h-0.5 bg-secondary mx-auto" />
              <p className="mt-4 text-muted-foreground max-w-xl mx-auto">{home.howItWorks.subtitle}</p>
            </div>
            <ContentListContext field="home.howItWorks.steps">
              {/* Desktop: horizontal */}
              <div className="hidden md:grid md:grid-cols-4 gap-0 relative">
                {/* Connecting line */}
                <div className="absolute top-8 left-[12.5%] right-[12.5%] h-px bg-border" aria-hidden="true" />
                {home.howItWorks.steps.map((step) => (
                  <div key={step.id} className="flex flex-col items-center text-center px-4">
                    <div className="relative z-10 w-16 h-16 rounded-full bg-primary flex items-center justify-center mb-5">
                      <span className="text-sm font-bold text-primary-foreground">{step.number}</span>
                    </div>
                    <h3 className="text-sm font-bold text-foreground mb-2">{step.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
                  </div>
                ))}
              </div>
              {/* Mobile: vertical */}
              <div className="md:hidden flex flex-col gap-0 relative pl-10">
                <div className="absolute left-4 top-4 bottom-4 w-px bg-border" aria-hidden="true" />
                {home.howItWorks.steps.map((step) => (
                  <div key={step.id} className="relative flex gap-5 pb-10 last:pb-0">
                    <div className="absolute -left-10 z-10 w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-primary-foreground">{step.number}</span>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ContentListContext>
          </div>
        </motion.section>

        {/* ── STATS BAR ── */}
        <motion.section
          variants={fadeIn}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          className="bg-primary py-14"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ContentListContext field="home.stats.items">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
                {home.stats.items.map((stat) => (
                  <div key={stat.id} className="flex flex-col items-center gap-2">
                    <span className="text-4xl font-bold text-primary-foreground">{stat.value}</span>
                    <span className="text-sm font-medium text-primary-foreground/60 uppercase tracking-widest">{stat.label}</span>
                  </div>
                ))}
              </div>
            </ContentListContext>
            <p className="mt-8 text-xs text-primary-foreground/30 text-center">
              Platform capabilities — not live database figures.
            </p>
          </div>
        </motion.section>
      </main>
    </>
  );
}
