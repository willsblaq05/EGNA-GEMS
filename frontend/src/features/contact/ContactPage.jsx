import { Clock, Mail, MapPin, MessageCircle } from 'lucide-react'
import usePageTitle from '../../hooks/usePageTitle'
import Container from '../../components/common/Container'
import SectionHeading from '../../components/common/SectionHeading'
import WhatsAppButton from '../../components/common/WhatsAppButton'
import { buildEnquiryMessage } from '../../utils/whatsapp'
import { SITE } from '../../config/site'
import ContactForm from './ContactForm'

/**
 * `/contact` — details on the left, enquiry form on the right.
 *
 * Every value comes from config/site.js: the address, email, hours
 * and WhatsApp number are written exactly once in the whole codebase.
 * Changing the business's details is a one-file edit.
 *
 * The contact methods are a <dl> because that is what they are —
 * term/description pairs — and semantic markup gives screen-reader
 * users the label/value relationship for free.
 */
const METHODS = [
  {
    icon: MessageCircle,
    term: 'WhatsApp',
    detail: SITE.whatsapp.display,
    note: 'Orders and questions',
  },
  {
    icon: Mail,
    term: 'Email',
    detail: SITE.email,
    href: `mailto:${SITE.email}`,
    note: 'For anything written',
  },
  {
    icon: MapPin,
    term: 'Location',
    detail: SITE.address,
  },
  {
    icon: Clock,
    term: 'Hours',
    detail: SITE.hours,
  },
]

export default function ContactPage() {
  usePageTitle('Contact')

  return (
    <>
      <section className="border-b border-charcoal-900/10 bg-cream-100">
        <Container width="md" className="py-14 text-center sm:py-16">
          <SectionHeading
            as="h1"
            eyebrow="Get in touch"
            title="Ask us anything"
            description="Questions about sizing, stock, or a piece you saw here — send a message and a person will answer it."
          />
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container width="lg">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            {/* --- Contact methods --- */}
            <div>
              <h2 className="text-2xl">Contact details</h2>

              <dl className="mt-8 flex flex-col gap-6">
                {METHODS.map(
                  ({ icon: Icon, term, detail, href, note }) => (
                    <div
                      key={term}
                      className="flex items-start gap-4 border-b border-charcoal-900/10 pb-6 last:border-0"
                    >
                      <span className="rounded-full border border-gold-200 bg-cream-50 p-2.5">
                        <Icon
                          className="h-4 w-4 text-gold-600"
                          aria-hidden="true"
                        />
                      </span>

                      <div className="min-w-0">
                        <dt className="font-sans text-[0.625rem] font-medium uppercase tracking-[0.2em] text-charcoal-400">
                          {term}
                        </dt>

                        <dd className="mt-1 break-words font-sans text-sm text-charcoal-900">
                          {href ? (
                            <a
                              href={href}
                              className="underline underline-offset-4 transition-colors hover:text-gold-600"
                            >
                              {detail}
                            </a>
                          ) : (
                            detail
                          )}
                          {note && (
                            <span className="mt-0.5 block font-sans text-xs text-charcoal-400">
                              {note}
                            </span>
                          )}
                        </dd>
                      </div>
                    </div>
                  ),
                )}
              </dl>

              <div className="mt-8">
                <WhatsAppButton message={buildEnquiryMessage()}>
                  Chat on WhatsApp
                </WhatsAppButton>
              </div>
            </div>

            {/* --- Form --- */}
            <div className="rounded-sm border border-charcoal-900/10 bg-cream-50 p-6 sm:p-8">
              <h2 className="text-2xl">Send a message</h2>
              <p className="mt-2 font-sans text-sm text-charcoal-600">
                Fill this in and we'll open WhatsApp with your message ready
                to send.
              </p>

              <div className="mt-6">
                <ContactForm />
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
