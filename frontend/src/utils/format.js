import { SITE } from '../config/site.js'

/**
 * Presentation-only helpers.
 *
 * Formatting lives here, never inside a component, so a price looks
 * identical on a card, a product page and the WhatsApp message — and
 * changing currency in config/site.js updates all of them at once.
 */

// Built once at module load rather than on every render.
const priceFormatter = new Intl.NumberFormat(SITE.currency.locale, {
  style: 'currency',
  currency: SITE.currency.code,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

/**
 * 145000 → "₦145,000"
 * @param {number} amount
 * @returns {string}
 */
export function formatPrice(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return ''
  return priceFormatter.format(amount)
}

/**
 * '2026-11-20' → "20 Nov 2026"
 * The `T00:00:00` avoids the date shifting a day in UTC timezones.
 * @param {string} isoDate
 * @returns {string}
 */
export function formatDate(isoDate) {
  if (!isoDate) return ''
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(SITE.currency.locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
