/**
 * Product page placeholder, shaped like the real layout: gallery
 * column left, details column right. Same reasoning as the grid
 * skeleton — the page must not jump when the data arrives.
 */
export default function ProductPageSkeleton() {
  return (
    <div role="status" className="w-full">
      <span className="sr-only">Loading product</span>

      <div
        aria-hidden="true"
        className="grid gap-10 lg:grid-cols-2 lg:gap-16"
      >
        <div className="aspect-[4/5] animate-pulse rounded-sm bg-cream-300" />

        <div className="flex flex-col gap-5">
          <div className="h-3 w-32 animate-pulse rounded-sm bg-cream-300" />
          <div className="h-9 w-3/4 animate-pulse rounded-sm bg-cream-300" />
          <div className="h-6 w-28 animate-pulse rounded-sm bg-cream-300" />
          <div className="mt-4 h-px w-full animate-pulse bg-cream-300" />
          <div className="h-4 w-full animate-pulse rounded-sm bg-cream-300" />
          <div className="h-4 w-5/6 animate-pulse rounded-sm bg-cream-300" />
          <div className="h-4 w-2/3 animate-pulse rounded-sm bg-cream-300" />
          <div className="mt-4 h-12 w-full animate-pulse rounded-sm bg-cream-300" />
        </div>
      </div>
    </div>
  )
}
