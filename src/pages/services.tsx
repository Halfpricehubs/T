import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Zap, Globe, MapPin, Search, Package, ClipboardList, Truck, ArrowRight } from 'lucide-react';
import { services } from 'virtual:content';

const ICON_MAP: Record<string, React.ReactNode> = {
  zap: <Zap size={22} />,
  globe: <Globe size={22} />,
  'map-pin': <MapPin size={22} />,
  search: <Search size={22} />,
  package: <Package size={22} />,
  clipboard: <ClipboardList size={22} />,
  truck: <Truck size={22} />,
};

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' as const } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.07 } } };

export default function ServicesPage() {
  return (
    <>
      <Helmet>
        <title>Shipping Services — TRANSVORA</title>
        <meta name="description" content="TRANSVORA provides express, international, domestic, freight, and package tracking services across 18+ global carriers." />
        <meta property="og:title" content="Shipping Services — TRANSVORA" />
        <meta property="og:description" content="Professional shipping and logistics solutions from TRANSVORA." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-primary text-primary-foreground py-20 pt-32">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <p className="text-xs font-semibold tracking-widest uppercase text-secondary mb-3">{services.hero.eyebrow}</p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">{services.hero.heading}</h1>
            <p className="text-primary-foreground/70 max-w-2xl mx-auto text-lg">{services.hero.subtext}</p>
          </div>
        </section>

        {/* Services grid */}
        <section className="py-xxl bg-background">
          <div className="max-w-content mx-auto px-4 sm:px-6">
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {services.services.map((svc) => (
                <motion.div
                  key={svc.id}
                  variants={fadeUp}
                  className="border border-border rounded-lg p-6 hover:shadow-md transition-shadow"
                >
                  <div className="w-10 h-10 rounded bg-secondary/10 text-secondary flex items-center justify-center mb-4">
                    {ICON_MAP[svc.icon] ?? <Package size={22} />}
                  </div>
                  <h2 className="text-base font-bold text-foreground mb-2">{svc.title}</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{svc.description}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Carriers */}
        <section className="py-xxl bg-muted">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-2">{services.carriers.heading}</h2>
            <p className="text-muted-foreground mb-10 max-w-xl mx-auto">{services.carriers.subtext}</p>
            <div className="flex flex-wrap justify-center gap-3">
              {services.carriers.names.map((name) => (
                <span
                  key={name}
                  className="px-4 py-2 bg-background border border-border rounded text-sm font-medium text-foreground"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-xxl bg-primary text-primary-foreground">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">{services.cta.heading}</h2>
            <p className="text-primary-foreground/70 mb-8 max-w-lg mx-auto">{services.cta.subtext}</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/track"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-secondary text-secondary-foreground font-semibold rounded hover:opacity-90 transition-all"
              >
                {services.cta.primaryLabel}
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-primary-foreground/30 text-primary-foreground font-semibold rounded hover:bg-primary-foreground/10 transition-all"
              >
                {services.cta.secondaryLabel}
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
