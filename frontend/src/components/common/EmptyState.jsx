import { SearchX } from 'lucide-react'

/**
 * "Nothing here" — used for empty search results, an empty cart, or a
 * category with no products.
 *
 * An empty state must never be a dead end: it always takes a `title`,
 * and should offer `action` so the visitor can recover (clear filters,
 * browse everything) rather than staring at a blank panel.
 *
 * @param {string} title          required, short and specific
 * @param {string} [description]  one sentence of guidance
 * @param {React.ReactNode} [action] a Button or link to recover
 * @param {React.ComponentType} [icon] lucide icon component
 */
export default function EmptyState({
  title,
  description,
  action,
  icon: Icon = SearchX,
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-sm border border-dashed border-charcoal-900/20 bg-cream-50 px-6 py-16 text-center">
      <Icon className="h-8 w-8 text-gold-400" aria-hidden="true" />

      <h2 className="text-2xl">{title}</h2>

      {description && (
        <p className="max-w-sm font-sans text-sm leading-relaxed text-charcoal-600">
          {description}
        </p>
      )}

      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
