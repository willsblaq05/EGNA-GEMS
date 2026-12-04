import { Search, X } from 'lucide-react'

/**
 * Labelled search field.
 *
 * ── Why the label exists even though it is invisible ─────────────
 * A placeholder is NOT a label. It disappears the moment someone
 * types, and many screen readers skip placeholders entirely. The
 * `<label htmlFor>` gives the input a permanent accessible name;
 * `sr-only` keeps it visually hidden without removing it from the
 * accessibility tree.
 *
 * @param {string} value
 * @param {(value: string) => void} onChange  called on every keystroke
 * @param {string} [id='shop-search']         must match the label's htmlFor
 */
export default function SearchBar({
  value,
  onChange,
  id = 'shop-search',
}) {
  return (
    <div className="relative w-full">
      <label htmlFor={id} className="sr-only">
        Search products
      </label>

      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400"
      />

      <input
        id={id}
        type="search"
        maxLength={100}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search product names…"
        autoComplete="off"
        className="w-full rounded-full border border-charcoal-900/15 bg-cream-50 py-3 pl-11 pr-11 font-sans text-sm text-charcoal-900 transition-colors placeholder:text-charcoal-400 focus:border-gold-500 focus:outline-none"
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-charcoal-600 transition-colors hover:bg-cream-200 hover:text-charcoal-900"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
