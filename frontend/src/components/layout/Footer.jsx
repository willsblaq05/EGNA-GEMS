import { Link } from 'react-router-dom'
import { Gem, Mail, MapPin, MessageCircle } from 'lucide-react'
import Container from '../common/Container'
import WhatsAppButton from '../common/WhatsAppButton'
import { buildEnquiryMessage } from '../../utils/whatsapp'
import { SITE } from '../../config/site'

/** Column heading used three times — keeps markup and styles in sync. */
function FooterHeading({ children }) {
  return (
    <h2 className="font-sans text-[0.6875rem] font-medium uppercase tracking-[0.28em] text-gold-600">
      {children}
    </h2>
  )
}

const QUICK_LINKS = [
  { to: '/shop', label: 'Shop' },
  { to: '/about', label: 'About us' },
  { to: '/contact', label: 'Contact' },
]

// Evaluated once at module load, not during render — keeps rendering
// pure so React can re-render without side effects.
const CURRENT_YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="border-t border-charcoal-900/10 bg-cream-50">
      <Container width="lg" className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-3">
        {/* --- Brand --- */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Gem className="h-5 w-5 text-gold-500" aria-hidden="true" />
            <span className="font-display text-lg tracking-[0.18em] text-charcoal-900">
              {SITE.name}
            </span>
          </div>
          <p className="max-w-xs font-sans text-sm leading-relaxed text-charcoal-600">
            {SITE.description}
          </p>
        </div>

        {/* --- Quick links --- */}
        <nav aria-label="Footer">
          <FooterHeading>Explore</FooterHeading>
          <ul className="mt-5 flex flex-col gap-3">
            {QUICK_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="font-sans text-sm text-charcoal-600 transition-colors hover:text-gold-600"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* --- Contact --- */}
        <div>
          <FooterHeading>Contact</FooterHeading>
          <ul className="mt-5 flex flex-col gap-3 font-sans text-sm text-charcoal-600">
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" aria-hidden="true" />
              {/* Real mailto action — not a dead placeholder link. */}
              <a
                href={`mailto:${SITE.email}`}
                className="transition-colors hover:text-gold-600"
              >
                {SITE.email}
              </a>
            </li>
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" aria-hidden="true" />
              <span>{SITE.address}</span>
            </li>
            <li className="flex items-start gap-3">
              <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" aria-hidden="true" />
              <span>{SITE.whatsapp.display}</span>
            </li>
            <li className="font-sans text-xs text-charcoal-400">{SITE.hours}</li>
          </ul>

          {/* Message text is built by utils/whatsapp.js — the number
              itself is never written in this file. */}
          <div className="mt-5">
            <WhatsAppButton message={buildEnquiryMessage()} size="sm">
              Chat on WhatsApp
            </WhatsAppButton>
          </div>
        </div>
      </Container>

      {/* --- Bottom bar --- */}
      <div className="border-t border-charcoal-900/10">
        <Container
          width="lg"
          className="flex flex-col items-center justify-between gap-2 py-5 text-center font-sans text-xs text-charcoal-400 sm:flex-row sm:text-left"
        >
          <p>
            © {CURRENT_YEAR} {SITE.name}. All rights reserved.
          </p>
          <p>Crafted with care</p>
        </Container>
      </div>
    </footer>
  )
}
