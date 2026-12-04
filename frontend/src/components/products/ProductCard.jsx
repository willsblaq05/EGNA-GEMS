import { Link } from 'react-router-dom'
import { getCategoryLabel } from '../../services/productService.js'
import { formatPrice } from '../../utils/format.js'

/**
 * One product tile: cover image, category, name, price, availability.
 *
 * ── One link, not two ────────────────────────────────────────────
 * The whole card is a single <Link>. Wrapping image + text together
 * gives exactly one tab stop and one accessible name. The alternative
 * (separate links on the image and the title) makes keyboard users
 * tab through every card twice.
 *
 * <article> inside <a> is valid HTML5 — <a> accepts flow content.
 *
 * @param {{ product: object }} props
 */
export default function ProductCard({ product }) {
  const { slug, name, price, images, category, categoryName, available } = product
  const cover = product.thumbnailUrl || images?.[0]

  return (
    <article className="group flex flex-col">
      <Link
        to={`/products/${slug}`}
        className="flex flex-col rounded-sm transition-colors"
      >
        {/* --- Cover --- */}
        <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-cream-300">
          {cover ? (
            <img
              src={cover}
              // alt="" because the link already contains the product
              // name as visible text — repeating it would make screen
              // readers announce the name twice for the same link.
              alt=""
              width={800}
              height={1000}
              // Native lazy-loading: images below the fold are not
              // fetched until the user scrolls near them.
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            // Graceful fallback if the data has no image at all.
            <div className="flex h-full w-full items-center justify-center font-sans text-[0.625rem] uppercase tracking-[0.2em] text-charcoal-400">
              No image
            </div>
          )}

          {!available && (
            <span className="absolute left-3 top-3 rounded-full bg-charcoal-900/85 px-3 py-1 font-sans text-[0.625rem] font-medium uppercase tracking-[0.18em] text-cream-50">
              Sold out
            </span>
          )}
        </div>

        {/* --- Text --- */}
        <div className="mt-4 flex flex-col gap-1.5">
          <p className="font-sans text-[0.625rem] font-medium uppercase tracking-[0.24em] text-gold-600">
            {getCategoryLabel(category, categoryName)}
          </p>

          <h3 className="text-lg leading-snug transition-colors group-hover:text-gold-600">
            {name}
          </h3>

          <p className="font-sans text-sm text-charcoal-600">
            {formatPrice(price)}
          </p>
        </div>
      </Link>
    </article>
  )
}
