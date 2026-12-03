import { cn } from '../../utils/cn'

/**
 * The repeating "eyebrow + heading + intro" block used by every
 * homepage section and page header.
 *
 * Why it is a component rather than copy-pasted markup: consistent
 * vertical rhythm is what makes a site feel designed. If each section
 * invents its own margin, the page reads as assembled, not composed.
 *
 * `as` exists for semantic correctness — a page has exactly one <h1>,
 * sections use <h2>, cards inside a section may use <h3>.
 *
 * @param {string} [eyebrow] small gold uppercase label above the title
 * @param {string} title
 * @param {string} [description] supporting paragraph
 * @param {'left'|'center'} [align='center']
 * @param {'h1'|'h2'|'h3'} [as='h2'] heading level — pick for document outline
 * @param {string} [className] extra classes on the wrapper
 */
export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  as: Tag = 'h2',
  className,
}) {
  const alignment =
    align === 'center' ? 'items-center text-center' : 'items-start text-left'

  return (
    <div className={cn('flex flex-col gap-3', alignment, className)}>
      {eyebrow && (
        <span className="font-sans text-[0.6875rem] font-medium uppercase tracking-[0.3em] text-gold-600">
          {eyebrow}
        </span>
      )}

      <Tag className="max-w-2xl text-3xl leading-[1.15] sm:text-4xl">
        {title}
      </Tag>

      {description && (
        <p className="max-w-xl font-sans text-sm leading-relaxed text-charcoal-600 sm:text-base">
          {description}
        </p>
      )}
    </div>
  )
}
