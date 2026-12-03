import heroImg from '../../assets/images/hero.svg'
import Container from '../../components/common/Container'
import Button from '../../components/common/Button'

/**
 * Hero — the first thing a visitor sees.
 *
 * Layout: copy left, imagery right on desktop; stacked on mobile so
 * the headline is read before the picture. The hero.svg artwork was
 * composed with its subject on the RIGHT and empty space on the left,
 * which is why it sits in the second grid column.
 *
 * Exactly one <h1> on the page — it lives here, and nowhere else.
 */
export default function HeroSection() {
  return (
    <section className="border-b border-charcoal-900/10 bg-cream-100">
      <Container
        width="lg"
        className="grid items-center gap-10 py-14 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-24"
      >
        {/* --- Copy --- */}
        <div className="flex flex-col items-start gap-6">
          <p className="font-sans text-[0.6875rem] font-medium uppercase tracking-[0.3em] text-gold-600">
            Fine accessories &amp; jewellery
          </p>

          <h1 className="max-w-lg text-4xl leading-[1.08] sm:text-5xl lg:text-6xl">
            Quiet luxury,{' '}
            <span className="italic text-gold-600">made to be worn</span> every
            day.
          </h1>

          <p className="max-w-md font-sans text-base leading-relaxed text-charcoal-600 sm:text-lg">
            Considered pieces in gold and pearl — designed to layer, to gift,
            and to keep.
          </p>

          <div className="flex flex-wrap gap-4 pt-1">
            <Button to="/shop" size="lg">
              Shop the collection
            </Button>
            <Button to="/about" variant="secondary" size="lg">
              Our story
            </Button>
          </div>
        </div>

        {/* --- Artwork --- */}
        <div className="relative">
          <img
            src={heroImg}
            alt=""
            width={1600}
            height={1000}
            // Loaded eagerly: this is the largest paint above the fold,
            // so deferring it would delay the first impression.
            loading="eager"
            decoding="async"
            className="w-full rounded-sm"
          />
          {/* Thin gold rule — a small editorial flourish that ties the
              image back to the accent colour used in the copy. */}
          <span
            aria-hidden="true"
            className="absolute -bottom-3 left-6 h-px w-24 bg-gold-400"
          />
        </div>
      </Container>
    </section>
  )
}
