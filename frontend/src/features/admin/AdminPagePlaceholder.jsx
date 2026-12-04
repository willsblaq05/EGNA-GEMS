export default function AdminPagePlaceholder({ title }) {
  return (
    <section aria-labelledby="admin-page-title" className="mx-auto w-full max-w-6xl">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">EGNA GEMS / Admin</p>
      <h1 id="admin-page-title" className="mt-2 text-3xl text-charcoal-900 sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-charcoal-600">
        This workspace is ready for {title.toLowerCase()} management. Its data and actions will be added in the upcoming dashboard milestones.
      </p>
    </section>
  )
}
