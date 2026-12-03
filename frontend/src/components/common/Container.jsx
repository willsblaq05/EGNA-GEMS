import { cn } from '../../utils/cn'

/**
 * Horizontal page wrapper.
 *
 * Owns the two decisions every section repeats: how wide content may
 * get, and how much side padding it has on small screens. Writing
 * `max-w-6xl mx-auto px-6` in fifty places means changing the layout
 * in fifty places — so it lives here instead.
 *
 * @param {'sm'|'md'|'lg'} [width='md']
 *   sm = narrow prose (contact form, about text)
 *   md = standard page content
 *   lg = product grids and hero sections
 * @param {boolean} [centered=true] centre horizontally (false = full bleed)
 */
const WIDTHS = {
  sm: 'max-w-3xl',
  md: 'max-w-6xl',
  lg: 'max-w-7xl',
}

export default function Container({
  width = 'md',
  centered = true,
  className,
  as: Tag = 'div',
  ...props
}) {
  return (
    <Tag
      className={cn(
        'w-full px-5 sm:px-6 lg:px-8',
        centered && 'mx-auto',
        WIDTHS[width],
        className,
      )}
      {...props}
    />
  )
}
