import { useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ArrowRight } from 'lucide-react';
import { faq } from 'virtual:content';

export default function FaqPage() {
  const [openId, setOpenId] = useState<string | null>(null);

  function toggle(id: string) {
    setOpenId((prev) => (prev === id ? null : id));
  }

  return (
    <>
      <Helmet>
        <title>FAQ — TRANSVORA</title>
        <meta name="description" content="Frequently asked questions about TRANSVORA shipment tracking, supported carriers, privacy, and how our platform works." />
        <meta property="og:title" content="FAQ — TRANSVORA" />
        <meta property="og:description" content="Answers to common questions about TRANSVORA tracking and services." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-primary text-primary-foreground py-20 pt-32">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <p className="text-xs font-semibold tracking-widest uppercase text-secondary mb-3">{faq.hero.eyebrow}</p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">{faq.hero.heading}</h1>
            <p className="text-primary-foreground/70 max-w-2xl mx-auto text-lg">{faq.hero.subtext}</p>
          </div>
        </section>

        {/* FAQ accordion */}
        <section className="py-xxl bg-background">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 flex flex-col gap-12">
            {faq.categories.map((cat) => (
              <div key={cat.id}>
                <h2 className="text-lg font-bold text-foreground mb-4 pb-3 border-b border-border">{cat.title}</h2>
                <div className="flex flex-col gap-2">
                  {cat.questions.map((q) => {
                    const isOpen = openId === q.id;
                    return (
                      <div key={q.id} className="border border-border rounded-lg overflow-hidden">
                        <button
                          onClick={() => toggle(q.id)}
                          aria-expanded={isOpen}
                          className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left bg-background hover:bg-muted transition-colors"
                        >
                          <span className="text-sm font-semibold text-foreground">{q.question}</span>
                          <ChevronDown
                            size={16}
                            className={`text-muted-foreground shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              key="answer"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: 'easeInOut' as const }}
                              className="overflow-hidden"
                            >
                              <div className="px-5 pb-5 pt-1 border-t border-border bg-muted/40">
                                <p className="text-sm text-muted-foreground leading-relaxed">{q.answer}</p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="py-xxl bg-muted border-t border-border">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-xl font-bold text-foreground mb-2">{faq.cta.heading}</h2>
            <p className="text-muted-foreground mb-6">{faq.cta.subtext}</p>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 bg-secondary text-secondary-foreground font-semibold rounded hover:opacity-90 transition-all"
            >
              {faq.cta.label}
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
