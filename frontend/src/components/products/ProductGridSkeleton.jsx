import { PRODUCT_GRID_CLASS } from './ProductGrid'

/**
 * Card-shaped placeholders shown while products load.
 *
 * Why skeletons rather than a spinner: a spinner communicates only
 * "wait", while blocks shaped like the incoming content communicate
 * "here is roughly what is coming" — and, crucially, they occupy the
 * same space, so nothing on the page shifts when the data lands.
 *
 * @param {number} [count=8] number of placeholder cards
 */
export default function ProductGridSkeleton({ count = 8 }) {
  return (
    <div role="status" className="w-full">
      {/* Announced to assistive tech... */}
      <span className="sr-only">Loading products</span>

      {/* ...while the visuals are hidden from it, so screen readers
          do not read out a wall of empty boxes. */}
      <ul aria-hidden="true" className={PRODUCT_GRID_CLASS}>
        {Array.from({ length: count }, (_, index) => (
          // Index keys are safe here: this list is static and never
          // filtered, reordered or appended to.
          <li key={index}>
            <div className="flex flex-col gap-3">
              <div className="aspect-[4/5] animate-pulse rounded-sm bg-cream-300" />
              <div className="h-3 w-1/3 animate-pulse rounded-sm bg-cream-300" />
              <div className="h-4 w-2/3 animate-pulse rounded-sm bg-cream-300" />
              <div className="h-3 w-1/4 animate-pulse rounded-sm bg-cream-300" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
