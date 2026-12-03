import Container from '../common/Container'
import Button from '../common/Button'
import WhatsAppButton from '../common/WhatsAppButton'
import { buildEnquiryMessage } from '../../utils/whatsapp'

/**
 * Closing call to action — the conversion band at the end of a page.
 *
 * ── Why this lives in components/sections/ ───────────────────────
 * It began as a homepage section. The moment the About page needed
 * the same band it stopped being page-specific: shared markup belongs
 * where both features can reach it, not imported across features
 * (which couples two otherwise independent pages).
 *
 * The charcoal surface is the only dark section on the site, which is
 * exactly why it works: after several cream sections the eye lands
 * here immediately. Contrast is used for emphasis, not decoration.
 *
 * The `light` button variant exists for this surface — `secondary`
 * uses charcoal text and would be invisible on charcoal.
 */
export default function WhatsAppCta() {
  return (
    <section className="bg-charcoal-900 py-16 sm:py-20">
      <Container
        width="md"
        className="flex flex-col items-center gap-6 text-center"
      >
        <p className="font-sans text-[0.6875rem] font-medium uppercase tracking-[0.3em] text-gold-400">
          Ordering is simple
        </p>

        <h2 className="max-w-xl text-3xl leading-[1.15] text-cream-50 sm:text-4xl">
          See something you like? Order on WhatsApp
        </h2>

        <p className="max-w-lg font-sans text-sm leading-relaxed text-cream-50/75 sm:text-base">
          Send us the piece you want, ask about sizing, or request a photo —
          a person on our side reads and answers every message.
        </p>

        <div className="flex flex-wrap justify-center gap-4 pt-2">
          {/* Message built by utils/whatsapp.js; the number lives in
              config/site.js and is never written here. */}
          <WhatsAppButton message={buildEnquiryMessage()} size="lg">
            Start a chat
          </WhatsAppButton>

          <Button to="/contact" variant="light" size="lg">
            Contact us
          </Button>
        </div>
      </Container>
    </section>
  )
}
