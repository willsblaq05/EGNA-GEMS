/**
 * Generic loading indicator for non-grid content.
 *
 * `role="status"` makes screen readers announce the message politely
 * without interrupting what the user is currently reading.
 *
 * For product listings prefer <ProductGridSkeleton/> — shaped placeholders
 * communicate "what is coming" far better than a spinner, and prevent
 * the layout jumping when data arrives.
 *
 * @param {string} [label='Loading…'] announced and displayed text
 */
export default function LoadingState({ label = 'Loading…' }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-4 py-20"
    >
      <span
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-2 border-gold-200 border-t-gold-500"
      />
      <span className="font-sans text-[0.6875rem] uppercase tracking-[0.24em] text-charcoal-400">
        {label}
      </span>
    </div>
  )
}
