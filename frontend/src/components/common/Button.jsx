import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

/**
 * Design-system button.
 *
 * Single source of truth for every button-like element on the site, so
 * spacing, radius, focus ring and hover behaviour never drift apart.
 *
 * Renders as one of three elements, chosen by props:
 *   to      → react-router <Link>   (in-app navigation)
 *   href    → <a>                   (external / mailto / wa.me)
 *   neither → <button>              (in-page action)
 *
 * This "element by prop" design exists because nesting a <button>
 * inside an <Link> is invalid HTML and breaks assistive tech.
 * One component, three valid outputs.
 *
 * Contrast note: `primary` is gold background + charcoal text (≈6.2:1),
 * which passes WCAG AA. Cream text on gold would be ≈2.8:1 and fail —
 * that is why the text is dark, not light.
 */

const BASE = [
  'inline-flex items-center justify-center gap-2',
  'font-medium uppercase tracking-[0.14em]',
  'rounded-full transition-colors duration-200',
  'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-gold-500',
  'disabled:pointer-events-none disabled:opacity-50',
].join(' ')

const VARIANTS = {
  /** Gold fill — the primary call to action. */
  primary: 'bg-gold-500 text-charcoal-900 hover:bg-gold-400 active:bg-gold-600',

  /** Outlined — secondary actions that must not compete with primary. */
  secondary:
    'border border-charcoal-900/25 text-charcoal-900 ' +
    'hover:border-charcoal-900 hover:bg-charcoal-900 hover:text-cream-50',

  /** Text-only — quiet actions such as "View all". */
  ghost: 'text-charcoal-600 hover:text-charcoal-900',

  /** For dark surfaces (the WhatsApp band, charcoal footers). */
  light:
    'border border-cream-50/30 text-cream-50 ' +
    'hover:border-cream-50 hover:bg-cream-50 hover:text-charcoal-900',
}

const SIZES = {
  sm: 'px-4 py-2 text-[0.6875rem]',
  md: 'px-6 py-3 text-[0.75rem]',
  lg: 'px-8 py-4 text-[0.8125rem]',
}

/**
 * @param {'primary'|'secondary'|'ghost'} [variant='primary']
 * @param {'sm'|'md'|'lg'} [size='md']
 * @param {boolean} [fullWidth=false] stretch to the container (mobile CTAs)
 * @param {string} [to] internal route → renders react-router Link
 * @param {string} [href] external URL → renders <a>
 * @param {string} [className] extra classes, appended last so they win
 * @param {object} props  onClick, disabled, aria-*, children...
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
  to,
  href,
  type = 'button',
  ...props
}) {
  const classes = cn(
    BASE,
    VARIANTS[variant],
    SIZES[size],
    fullWidth && 'w-full',
    className,
  )

  // Internal navigation — client-side, no page reload.
  if (to) {
    return (
      <Link to={to} className={classes} {...props} />
    )
  }

  // External destination (mailto:, https:, wa.me) opens in this tab.
  if (href) {
    return (
      <a href={href} className={classes} {...props} />
    )
  }

  // Default: a real button.
  // `type="button"` stops it accidentally submitting a surrounding <form>.
  return (
    <button type={type} className={classes} {...props} />
  )
}
