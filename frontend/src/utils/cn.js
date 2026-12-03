/**
 * Join class names, dropping anything falsy.
 *
 * Why this exists: variant logic produces conditional strings —
 *   `cn('base', isActive && 'active', className)`
 * Without it you end up with `'base  undefined active'` junk in the DOM.
 *
 * Deliberately NOT using `clsx`/`tailwind-merge`: those are dependencies,
 * and our needs are this simple. Revisit only if we need class merging
 * (e.g. overriding a component's internal classes from outside).
 *
 * @param {...(string | false | null | undefined)} classes
 * @returns {string}
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}
