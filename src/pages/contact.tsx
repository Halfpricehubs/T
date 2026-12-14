import { useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { contact } from 'virtual:content';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate() {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Please enter your name.';
    if (!email.trim() || !/^[^@]+@[^@]+\.[^@]+$/.test(email)) e.email = 'Please enter a valid email address.';
    if (!subject) e.subject = 'Please select a subject.';
    if (!message.trim() || message.trim().length < 10) e.message = 'Please enter a message (at least 10 characters).';
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setSubmitError('');
    setSending(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not send your message.');
      setSubmitted(true);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not send your message. Please try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>Contact Us — TRANSVORA</title>
        <meta name="description" content="Contact TRANSVORA with questions about your shipment, tracking, or our services. We respond within 1–2 business days." />
        <meta property="og:title" content="Contact Us — TRANSVORA" />
        <meta property="og:description" content="Get in touch with the TRANSVORA team." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-primary text-primary-foreground py-20 pt-32">
          <div className="max-w-content mx-auto px-4 sm:px-6 text-center">
            <p className="text-xs font-semibold tracking-widest uppercase text-secondary mb-3">{contact.hero.eyebrow}</p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">{contact.hero.heading}</h1>
            <p className="text-primary-foreground/70 max-w-2xl mx-auto text-lg">{contact.hero.subtext}</p>
          </div>
        </section>

        <section className="py-xxl bg-background">
          <div className="max-w-content mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

              {/* Form */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, ease: 'easeOut' as const }}
                className="lg:col-span-2"
              >
                {submitted ? (
                  <div className="flex flex-col items-center gap-4 py-16 text-center">
                    <CheckCircle size={48} className="text-accent" />
                    <h2 className="text-xl font-bold text-foreground">{contact.form.successHeading}</h2>
                    <p className="text-muted-foreground max-w-sm">{contact.form.successText}</p>
                    <button
                      onClick={() => { setSubmitted(false); setName(''); setEmail(''); setSubject(''); setMessage(''); setSubmitError(''); }}
                      className="mt-4 text-sm text-secondary hover:underline"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                    {submitError && <p role="alert" className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-3">{submitError}</p>}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="contact-name" className="text-sm font-semibold text-foreground">{contact.form.nameLabel}</label>
                        <input
                          id="contact-name"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="px-4 py-3 text-sm rounded border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          placeholder="John Smith"
                        />
                        {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="contact-email" className="text-sm font-semibold text-foreground">{contact.form.emailLabel}</label>
                        <input
                          id="contact-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="px-4 py-3 text-sm rounded border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          placeholder="you@example.com"
                        />
                        {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="contact-subject" className="text-sm font-semibold text-foreground">{contact.form.subjectLabel}</label>
                      <select
                        id="contact-subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="px-4 py-3 text-sm rounded border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="">Select a subject…</option>
                        {contact.form.subjectOptions.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                      {errors.subject && <p className="text-xs text-destructive">{errors.subject}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="contact-message" className="text-sm font-semibold text-foreground">{contact.form.messageLabel}</label>
                      <textarea
                        id="contact-message"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={6}
                        className="px-4 py-3 text-sm rounded border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                        placeholder="Describe your inquiry…"
                      />
                      {errors.message && <p className="text-xs text-destructive">{errors.message}</p>}
                    </div>
                    <button
                      type="submit"
                      disabled={sending}
                      className="self-start disabled:opacity-60 px-6 py-3 bg-secondary text-secondary-foreground text-sm font-semibold rounded hover:opacity-90 active:scale-95 transition-all"
                    >
                      {sending ? 'Sending…' : contact.form.submitLabel}
                    </button>
                  </form>
                )}
              </motion.div>

              {/* Sidebar info */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' as const }}
                className="flex flex-col gap-6"
              >
                <div className="bg-muted rounded-lg p-6 border border-border">
                  <h2 className="text-base font-bold text-foreground mb-3">{contact.info.heading}</h2>
                  <p className="text-sm text-muted-foreground mb-4">{contact.info.trackingNote}</p>
                  <Link
                    to="/track"
                    className="inline-flex items-center gap-2 text-sm text-secondary font-semibold hover:underline"
                  >
                    {contact.info.trackingLabel}
                    <ArrowRight size={14} />
                  </Link>
                </div>
                <div className="bg-muted rounded-lg p-6 border border-border">
                  <p className="text-sm text-muted-foreground mb-4">{contact.faqNote.text}</p>
                  <Link
                    to="/faq"
                    className="inline-flex items-center gap-2 text-sm text-secondary font-semibold hover:underline"
                  >
                    {contact.faqNote.label}
                    <ArrowRight size={14} />
                  </Link>
                </div>
                <p className="text-xs text-muted-foreground">{contact.info.responseTime}</p>
              </motion.div>

            </div>
          </div>
        </section>
      </main>
    </>
  );
}
