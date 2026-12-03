import editorialImg from '../../assets/images/editorial.svg'
import Container from '../../components/common/Container'
import Button from '../../components/common/Button'

/**
 * Promotional / editorial band.
 *
 * Deliberately mirrors the hero's structure but reverses the column
 * order, so scrolling produces an alternating rhythm instead of two
 * identical image-left blocks in a row. That alternation is a large
 * part of what makes a page read as "editorial" rather than "template".
 */
export default function EditorialSection() {
  return (
    <section className="bg-cream-50 py-16 sm:py-24">
      <Container
        width="lg"
        className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
      >
        {/* --- Artwork (first on mobile, left on desktop) --- */}
        <img
          src={editorialImg}
          alt=""
          width={1600}
          height={1000}
          loading="lazy"
          decoding="async"
          className="w-full rounded-sm"
        />

        {/* --- Copy --- */}
        <div className="flex flex-col items-start gap-6">
          <p className="font-sans text-[0.6875rem] font-medium uppercase tracking-[0.3em] text-gold-600">
            The edit
          </p>

          <h2 className="max-w-md text-3xl leading-[1.15] sm:text-4xl">
            Layered, stacked, and never quite finished
          </h2>

          <p className="max-w-md font-sans text-sm leading-relaxed text-charcoal-600 sm:text-base">
            Our pieces are designed to be combined. Start with a single chain,
            add a band, then another — the point is that it never has to be
            finished. Every design is made to sit comfortably beside the ones
            you already own.
          </p>

          <Button to="/shop" variant="secondary" size="lg">
            Explore the edit
          </Button>
        </div>
      </Container>
    </section>
  )
}
