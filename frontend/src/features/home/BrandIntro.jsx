import Container from '../../components/common/Container'
import SectionHeading from '../../components/common/SectionHeading'
import Button from '../../components/common/Button'
import { PILLARS, STORY } from '../../data/brand'

/**
 * Brand introduction — a short version of the story, with a link to
 * the full About page rather than a wall of text on the homepage.
 *
 * The three pillars come from data/brand.js, shared with the About
 * page, so the two can never drift into saying different things.
 * Depth belongs on /about — this section stays short on purpose.
 */
export default function BrandIntro() {
  return (
    <section className="py-16 sm:py-24">
      <Container width="lg">
        <SectionHeading
          eyebrow="Our story"
          title="A small studio with a simple idea"
          description={STORY.lead}
        />

        <ul className="mt-14 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {PILLARS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-col items-start gap-3">
              <span className="rounded-full border border-gold-200 bg-cream-50 p-3">
                <Icon className="h-5 w-5 text-gold-600" aria-hidden="true" />
              </span>

              <h3 className="text-xl">{title}</h3>

              <p className="font-sans text-sm leading-relaxed text-charcoal-600">
                {text}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-12 flex justify-center">
          <Button to="/about" variant="ghost">
            Read our story →
          </Button>
        </div>
      </Container>
    </section>
  )
}
