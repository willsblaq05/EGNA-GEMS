/**
 * Category filter chips.
 *
 * ── Why buttons and not a <select> ───────────────────────────────
 * Categories are the primary way people browse this catalogue, and
 * six options fit on screen. Showing them all beats hiding them
 * behind a dropdown — but on a narrow phone they would wrap into
 * three messy rows, so the row scrolls horizontally instead.
 *
 * ── Why aria-pressed ─────────────────────────────────────────────
 * These are toggle buttons, not links: selecting one updates the
 * category query and asks the API for that catalogue page.
 * `aria-pressed` tells a screen reader which filter is active.
 *
 * @param {{slug: string, label: string, count: number}[]} categories
 * @param {string} value       active slug, or 'all'
 * @param {(slug: string) => void} onChange
 * @param {number|null} [allCount] product count for the "All" chip
 */
export default function CategoryFilter({
  categories,
  value,
  onChange,
  allCount = null,
}) {
  const items = [
    { slug: 'all', label: 'All', count: allCount },
    ...categories,
  ]

  return (
    <div
      role="group"
      aria-label="Filter by category"
      className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {items.map((item) => {
        const isActive = value === item.slug

        return (
          <button
            key={item.slug}
            type="button"
            onClick={() => onChange(item.slug)}
            aria-pressed={isActive}
            className={[
              'flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2',
              'font-sans text-[0.6875rem] font-medium uppercase tracking-[0.14em]',
              'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500',
              isActive
                ? 'border-gold-500 bg-gold-500 text-charcoal-900'
                : 'border-charcoal-900/15 text-charcoal-600 hover:border-charcoal-900/40 hover:text-charcoal-900',
            ].join(' ')}
          >
            {item.label}
            {typeof item.count === 'number' && (
              <span
                aria-label={`${item.count} pieces`}
                className={
                  isActive ? 'text-charcoal-900/60' : 'text-charcoal-400'
                }
              >
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
