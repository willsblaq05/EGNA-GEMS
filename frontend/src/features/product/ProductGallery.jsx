import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/**
 * Image gallery: one large view plus thumbnails when there is more
 * than one image.
 *
 * ── Why local state instead of props ─────────────────────────────
 * Which image is showing is purely view-level — it is not product
 * data, so it never belongs in the service layer or the URL. The
 * component owns it and resets naturally: ProductPage renders this
 * with `key={product.slug}`, so moving to another product remounts
 * the gallery and returns it to image 1.
 *
 * ── Accessibility ────────────────────────────────────────────────
 * Thumbnails are real <button>s (keyboard reachable), the active one
 * carries aria-current, and both arrows have explicit aria-labels —
 * "Previous image" means something to a screen reader; a chevron
 * glyph alone means nothing.
 *
 * @param {string[]} images
 * @param {string} name used to build descriptive alt text
 */
export default function ProductGallery({ images, name }) {
  const [index, setIndex] = useState(0)

  const count = images.length
  const hasMultiple = count > 1
  const current = images[index]

  const goPrevious = () => setIndex((i) => (i - 1 + count) % count)
  const goNext = () => setIndex((i) => (i + 1) % count)

  if (!current) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-sm bg-cream-300 font-sans text-[0.625rem] uppercase tracking-[0.2em] text-charcoal-400">
        No image
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {/* --- Main view --- */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-cream-300">
        <img
          src={current}
          // Descriptive alt: unlike the card, the gallery IS the
          // product's visual content, not decoration beside its name.
          alt={`${name} — view ${index + 1} of ${count}`}
          width={800}
          height={1000}
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover"
        />

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrevious}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-cream-50/90 p-2.5 text-charcoal-900 shadow-sm transition-colors hover:bg-cream-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-cream-50/90 p-2.5 text-charcoal-900 shadow-sm transition-colors hover:bg-cream-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Counter helps everyone — on a touch screen, swiping
                thumbnails is fiddly and the count gives orientation. */}
            <span className="absolute bottom-3 right-3 rounded-full bg-charcoal-900/80 px-3 py-1 font-sans text-[0.625rem] tracking-widest text-cream-50">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {/* --- Thumbnails (only when there is a choice to make) --- */}
      {hasMultiple && (
        <ul className="flex gap-3">
          {images.map((image, imageIndex) => (
            <li key={image}>
              <button
                type="button"
                onClick={() => setIndex(imageIndex)}
                aria-label={`Show view ${imageIndex + 1}`}
                aria-current={imageIndex === index}
                className={[
                  'block w-16 overflow-hidden rounded-sm border-2 transition-colors sm:w-20',
                  imageIndex === index
                    ? 'border-gold-500'
                    : 'border-transparent opacity-60 hover:opacity-100',
                ].join(' ')}
              >
                <img
                  src={image}
                  alt=""
                  width={80}
                  height={100}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/5] w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
