import usePageTitle from '../../hooks/usePageTitle'
import Container from '../../components/common/Container'
import SectionHeading from '../../components/common/SectionHeading'
import Button from '../../components/common/Button'
import WhatsAppCta from '../../components/sections/WhatsAppCta'
import { PILLARS, STORY, CARE_TIPS } from '../../data/brand'

/**
 * `/about` — the full brand story.
 *
 * Structure: intro → story + pull quote → shared values → care
 * guidance → conversion band. Text-forward and image-free on purpose:
 * the homepage already carries the brand photography, and repeating
 * it here would make the two pages feel like the same page.
 *
 * Heading levels: one <h1> at the top, <h2> per section, <h3> inside
 * the values and care lists — a correct document outline is what
 * lets a screen-reader user jump between sections.
 */
export default function AboutPage() {
  usePageTitle('About')

  return (
    <>
      {/* --- Intro --- */}
      <section className="border-b border-charcoal-900/10 bg-cream-100">
        <Container width="md" className="py-16 text-center sm:py-24">
          <SectionHeading
            as="h1"
            eyebrow="Our story"
            title="Made to be worn, not saved for later"
            description={STORY.lead}
          />
        </Container>
      </section>

      {/* --- Story --- */}
      <section className="py-16 sm:py-24">
        <Container width="md">
          <div className="flex flex-col gap-6">
            {STORY.paragraphs.map((paragraph, index) => (
              <p
                // Index keys are safe: this list is static content,
                // never filtered, reordered or appended to.
                key={index}
                className="font-sans text-base leading-relaxed text-charcoal-800 sm:text-lg"
              >
                {paragraph}
              </p>
            ))}
          </div>

          {/* Pull quote — the one moment of typographic drama on the
              page. The gold rule echoes the hero's flourish, so the
              About page still reads as the same brand. */}
          <figure className="mt-14 border-l-2 border-gold-500 pl-6 sm:pl-8">
            <blockquote className="font-display text-2xl italic leading-snug text-charcoal-900 sm:text-3xl">
              “{STORY.quote}”
            </blockquote>
            <figcaption className="mt-3 font-sans text-[0.6875rem] uppercase tracking-[0.2em] text-charcoal-400">
              The test we design against
            </figcaption>
          </figure>
        </Container>
      </section>

      {/* --- Values (same three as the homepage, one source) --- */}
      <section className="border-y border-charcoal-900/10 bg-cream-50 py-16 sm:py-20">
        <Container width="lg">
          <SectionHeading
            eyebrow="What we hold to"
            title="Three things we don't compromise"
          />

          <ul className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {PILLARS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col items-start gap-3">
                <span className="rounded-full border border-gold-200 bg-cream-100 p-3">
                  <Icon className="h-5 w-5 text-gold-600" aria-hidden="true" />
                </span>

                <h3 className="text-xl">{title}</h3>

                <p className="font-sans text-sm leading-relaxed text-charcoal-600">
                  {text}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* --- Care --- */}
      <section className="py-16 sm:py-24">
        <Container width="lg">
          <SectionHeading
            eyebrow="Looking after it"
            title="Keep every piece at its best"
            description="Jewellery lasts far longer when it is worn with a little care. Three habits are enough."
          />

          <ul className="mt-12 grid gap-8 sm:grid-cols-3">
            {CARE_TIPS.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="rounded-sm border border-charcoal-900/10 bg-cream-50 p-6"
              >
                <Icon
                  className="h-5 w-5 text-gold-600"
                  aria-hidden="true"
                />
                <h3 className="mt-4 text-lg">{title}</h3>
                <p className="mt-2 font-sans text-sm leading-relaxed text-charcoal-600">
                  {text}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-12 flex flex-wrap justify-center gap-4">
            <Button to="/shop">Shop the collection</Button>
            <Button to="/contact" variant="secondary">
              Ask us anything
            </Button>
          </div>
        </Container>
      </section>

      {/* Shared conversion band — imported from components/sections/,
          not from another feature's folder. */}
      <WhatsAppCta />
    </>
  )
}
