import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { about } from 'virtual:content';

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' as const } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } };

export default function AboutPage() {
  return (
    <>
      <Helmet>
        <title>About TRANSVORA — Global Logistics & Shipment Tracking</title>
        <meta name="description" content="TRANSVORA is an independent logistics and shipment management platform. Learn about our mission, values, and how we serve customers worldwide." />
        <meta property="og:title" content="About TRANSVORA" />
        <meta property="og:description" content="Moving Shipments. Connecting Destinations. Learn about TRANSVORA." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-primary text-primary-foreground py-20 pt-32">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <p className="text-xs font-semibold tracking-widest uppercase text-secondary mb-3">{about.hero.eyebrow}</p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">{about.hero.heading}</h1>
            <p className="text-primary-foreground/70 max-w-2xl mx-auto text-lg">{about.hero.subtext}</p>
          </div>
        </section>

        {/* Mission */}
        <section className="py-xxl bg-background">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, ease: 'easeOut' as const }}
            >
              <h2 className="text-2xl font-bold text-foreground mb-6">{about.mission.heading}</h2>
              <div className="flex flex-col gap-4">
                {about.mission.body.map((p) => (
                  <p key={p.id} className="text-muted-foreground leading-relaxed text-base">{p.text}</p>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Values */}
        <section className="py-xxl bg-muted">
          <div className="max-w-content mx-auto px-4 sm:px-6">
            <h2 className="text-2xl font-bold text-foreground mb-10 text-center">Our Values</h2>
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {about.values.map((v) => (
                <motion.div key={v.id} variants={fadeUp} className="bg-background border border-border rounded-lg p-6">
                  <h3 className="text-base font-bold text-foreground mb-2">{v.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{v.description}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Platform */}
        <section className="py-xxl bg-background">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, ease: 'easeOut' as const }}
            >
              <h2 className="text-2xl font-bold text-foreground mb-6">{about.platform.heading}</h2>
              <div className="flex flex-col gap-4">
                {about.platform.body.map((p) => (
                  <p key={p.id} className="text-muted-foreground leading-relaxed">{p.text}</p>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-xxl bg-primary text-primary-foreground">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-2xl font-bold mb-3">{about.cta.heading}</h2>
            <p className="text-primary-foreground/70 mb-8 max-w-md mx-auto">{about.cta.subtext}</p>
            <Link
              to="/track"
              className="inline-flex items-center gap-2 px-6 py-3 bg-secondary text-secondary-foreground font-semibold rounded hover:opacity-90 transition-all"
            >
              {about.cta.label}
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
