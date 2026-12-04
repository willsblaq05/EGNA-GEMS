import ProductGrid from './ProductGrid'
import ProductGridSkeleton from './ProductGridSkeleton'
import EmptyState from '../common/EmptyState'
import ErrorState from '../common/ErrorState'

/**
 * The four render states of any product collection, in one place.
 *
 * ── Why this exists ──────────────────────────────────────────────
 * The homepage featured rail and the shop catalogue both need the
 * same decision tree: loading → error → empty → grid. Duplicating it
 * meant two places to fix when the states changed (and one of them
 * would inevitably be forgotten).
 *
 * ── Why fetching stays in the page ───────────────────────────────
 * This component is purely presentational: it receives already-fetched
 * state. The shop requests a filtered backend page, while the homepage
 * requests a small fixed list; both share these visual states.
 *
 * @param {object[]} [products]  resolved data (null while loading)
 * @param {boolean} loading
 * @param {Error|null} [error]
 * @param {() => void} [onRetry] wired to the error state's button
 * @param {number} [skeletonCount=8]
 * @param {string} emptyTitle        required when the list can be empty
 * @param {string} [emptyDescription]
 * @param {React.ReactNode} [emptyAction]
 */
export default function ProductList({
  products,
  loading,
  error,
  onRetry,
  skeletonCount = 8,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyAction,
}) {
  // No data yet → shaped placeholders, so nothing jumps on arrival.
  if (loading && !products) {
    return <ProductGridSkeleton count={skeletonCount} />
  }

  // Failed with nothing to fall back on → offer a retry.
  if (error && !products) {
    return <ErrorState onRetry={onRetry} />
  }

  // Resolved, but genuinely empty (e.g. a search with no matches).
  if (!products?.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    )
  }

  // Show what we have — even if a background refresh is in flight.
  return <ProductGrid products={products} />
}
