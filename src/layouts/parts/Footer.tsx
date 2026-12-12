import { Link } from 'react-router';

const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Track Shipment', href: '/track' },
  { label: 'Services', href: '/services' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'FAQ', href: '/faq' },
];

const legalLinks = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms and Conditions', href: '/terms' },
];

export default function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-primary-foreground/10">
          {/* Brand */}
          <div className="flex flex-col gap-4">
            <Link to="/">
              <img
                src="/transvora-logo.png"
                alt="TRANSVORA — Track, Ship, Deliver"
                width={1055}
                height={521}
                loading="lazy"
                className="block h-16 w-auto object-contain rounded-md bg-white px-3 py-2 self-start"
              />
            </Link>
            <p className="text-sm text-primary-foreground/60 leading-relaxed max-w-xs">
              Moving Shipments. Connecting Destinations.
            </p>
            <p className="text-sm text-primary-foreground/50 leading-relaxed max-w-xs">
              An independent multi-carrier logistics and shipment tracking platform providing real-time visibility across global courier networks.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-xs font-semibold text-primary-foreground/40 tracking-widest uppercase mb-4">Navigation</h3>
            <nav aria-label="Footer links" className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="text-sm text-primary-foreground/70 hover:text-primary-foreground transition-colors duration-150"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-xs font-semibold text-primary-foreground/40 tracking-widest uppercase mb-4">Support</h3>
            <div className="flex flex-col gap-3">
              <div>
                <p className="text-xs text-primary-foreground/40 mb-1">Email Support</p>
                <a
                  href="mailto:support@transvora.org"
                  className="text-sm text-primary-foreground/70 hover:text-primary-foreground transition-colors"
                >
                  support@transvora.org
                </a>
              </div>
              <div className="flex flex-col gap-2 mt-2">
                {legalLinks.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    className="text-sm text-primary-foreground/70 hover:text-primary-foreground transition-colors duration-150"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="text-xs text-primary-foreground/40">
            © 2026 TRANSVORA. All rights reserved.
          </p>
          <p className="text-xs text-primary-foreground/30 max-w-md sm:text-right">
            TRANSVORA is an independent logistics platform. Not affiliated with FedEx, UPS, DHL, USPS, or any other carrier.
          </p>
        </div>
      </div>
    </footer>
  );
}
