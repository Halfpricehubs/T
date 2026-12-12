import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle } from 'lucide-react';
import { how_it_works } from 'virtual:content';

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' as const } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.1 } } };

export default function HowItWorksPage() {
  return (
    <>
      <Helmet>
        <title>How It Works — TRANSVORA</title>
        <meta name="description" content="Learn how TRANSVORA manages shipments and provides transparent tracking from registration to delivery." />
        <meta property="og:title" content="How It Works — TRANSVORA" />
        <meta property="og:description" content="Simple, transparent shipment tracking with TRANSVORA." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-primary text-primary-foreground py-20 pt-32">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <p className="text-xs font-semibold tracking-widest uppercase text-secondary mb-3">{how_it_works.hero.eyebrow}</p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">{how_it_works.hero.heading}</h1>
            <p className="text-primary-foreground/70 max-w-2xl mx-auto text-lg">{how_it_works.hero.subtext}</p>
          </div>
        </section>

        {/* Steps */}
        <section className="py-xxl bg-background">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="flex flex-col gap-0"
            >
              {how_it_works.steps.map((step, idx) => (
                <motion.div key={step.id} variants={fadeUp} className="relative flex gap-6 pb-12 last:pb-0">
                  {/* Connector line */}
                  {idx < how_it_works.steps.length - 1 && (
                    <div className="absolute left-6 top-14 bottom-0 w-px bg-border" aria-hidden="true" />
                  )}
                  {/* Step number circle */}
                  <div className="shrink-0 w-12 h-12 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-bold text-sm z-10">
                    {step.number}
                  </div>
                  <div className="pt-2.5">
                    <h2 className="text-lg font-bold text-foreground mb-2">{step.title}</h2>
                    <p className="text-muted-foreground leading-relaxed">{step.description}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Transparency */}
        <section className="py-xxl bg-muted">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, ease: 'easeOut' as const }}
            >
              <h2 className="text-2xl font-bold text-foreground mb-6">{how_it_works.transparency.heading}</h2>
              <div className="flex flex-col gap-4">
                {how_it_works.transparency.body.map((p) => (
                  <div key={p.id} className="flex gap-3">
                    <CheckCircle size={18} className="text-accent shrink-0 mt-0.5" />
                    <p className="text-muted-foreground leading-relaxed">{p.text}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* FAQ teaser */}
        <section className="py-xxl bg-background border-t border-border">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-xl font-bold text-foreground mb-2">{how_it_works.faqTeaser.heading}</h2>
            <p className="text-muted-foreground mb-6">{how_it_works.faqTeaser.subtext}</p>
            <Link
              to="/faq"
              className="inline-flex items-center gap-2 px-6 py-3 bg-secondary text-secondary-foreground font-semibold rounded hover:opacity-90 transition-all"
            >
              {how_it_works.faqTeaser.label}
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
