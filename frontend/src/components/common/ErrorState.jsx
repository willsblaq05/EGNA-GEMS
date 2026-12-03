import { TriangleAlert } from 'lucide-react'
import Button from './Button'

/**
 * Something failed while loading.
 *
 * Deliberately offers a retry rather than just reporting bad news —
 * transient network failures are the common case, and a visitor whose
 * only option is "reload the whole tab" has been let down.
 *
 * @param {string} [title='Something went wrong']
 * @param {string} [description] shown under the title
 * @param {() => void} [onRetry]  wires the "Try again" button; omitted → no button
 */
export default function ErrorState({
  title = 'Something went wrong',
  description = "We couldn't load this right now. Check your connection and try again.",
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-sm border border-danger/30 bg-cream-50 px-6 py-16 text-center"
    >
      <TriangleAlert className="h-8 w-8 text-danger" aria-hidden="true" />

      <h2 className="text-2xl">{title}</h2>

      <p className="max-w-sm font-sans text-sm leading-relaxed text-charcoal-600">
        {description}
      </p>

      {onRetry && (
        <div className="mt-2">
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  )
}
