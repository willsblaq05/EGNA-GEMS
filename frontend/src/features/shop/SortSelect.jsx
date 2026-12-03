/**
 * Sort control.
 *
 * A native <select> rather than a custom dropdown: it is keyboard
 * accessible, screen-reader accessible and touch-friendly for free,
 * and a custom one would have to reimplement all of that — plus a
 * custom listbox is where accessibility bugs usually live.
 *
 * @param {string} value  'newest' | 'price-asc' | 'price-desc'
 * @param {(sort: string) => void} onChange
 * @param {string} [id='shop-sort']
 */
const OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
]

export default function SortSelect({ value, onChange, id = 'shop-sort' }) {
  return (
    <div className="w-full sm:w-56">
      <label
        htmlFor={id}
        className="mb-1.5 block font-sans text-[0.625rem] font-medium uppercase tracking-[0.2em] text-charcoal-400"
      >
        Sort by
      </label>

      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-full border border-charcoal-900/15 bg-cream-50 px-4 py-3 font-sans text-sm text-charcoal-900 transition-colors focus:border-gold-500 focus:outline-none"
      >
        {OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
