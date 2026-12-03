import { SITE } from '../config/site.js'
import { formatPrice } from './format.js'

/**
 * ── WhatsApp ordering, in one place ──────────────────────────────
 *
 * Nothing outside this file may build a wa.me URL or know the phone
 * number. The number lives in config/site.js; every message template
 * lives here. Change either in one place and the whole site follows.
 *
 * ── Why encodeURIComponent ────────────────────────────────────────
 * wa.me expects the message as a single query parameter. Raw spaces,
 * newlines, `&` and `#` would truncate or corrupt it — `&` in
 * particular would end the `text` parameter early and silently drop
 * everything after it. encodeURIComponent escapes all of those.
 * Newlines become `%0A`, which WhatsApp renders as line breaks.
 */

/**
 * Strip everything that is not a digit.
 * '+234 800-000-0000' → '2348000000000'
 *
 * @param {string} phone
 * @returns {string}
 */
export function normalisePhone(phone) {
  return String(phone ?? '').replace(/\D/g, '')
}

/**
 * Build a WhatsApp deep link.
 *
 * @param {string} [message=''] plain text; encoded automatically
 * @param {string} [phone=SITE.whatsapp.e164]
 * @returns {string|null} null when no number is configured, so callers
 *   can disable the control instead of shipping a dead link.
 *
 * @example buildWhatsAppUrl('Hello') → 'https://wa.me/2348000000000?text=Hello'
 */
export function buildWhatsAppUrl(message = '', phone = SITE.whatsapp.e164) {
  const digits = normalisePhone(phone)
  if (!digits) return null

  const query = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${digits}${query}`
}

/**
 * The message pre-filled when a customer taps "Order on WhatsApp"
 * from a product page.
 *
 * @param {object} product
 * @param {{ origin?: string }} [options] absolute origin, so the link
 *   in the message works outside the visitor's own browser session
 * @returns {string}
 */
export function buildOrderMessage(product, { origin = '' } = {}) {
  const lines = [
    `Hello ${SITE.name},`,
    '',
    'I would like to order:',
    '',
    `• ${product.name}`,
    `• Price: ${formatPrice(product.price)}`,
  ]

  if (origin) {
    lines.push(`• Link: ${origin}/products/${product.slug}`)
  }

  lines.push(
    '',
    product.available
      ? 'Is it available?'
      : 'When will this be back in stock?',
  )

  return lines.join('\n')
}

/**
 * General enquiry used by the footer and contact page.
 *
 * @param {string} [subject=''] optional opening line
 * @returns {string}
 */
export function buildEnquiryMessage(subject = '') {
  return [
    `Hello ${SITE.name},`,
    '',
    subject || 'I would like to enquire about your collections.',
  ].join('\n')
}

/**
 * Message composed by the contact form.
 *
 * ── Why email is included in the WhatsApp text ───────────────────
 * There is no backend in this phase, so the form cannot actually send
 * mail. Routing it through WhatsApp means the enquiry genuinely
 * arrives — and quoting the sender's email back gives the merchant a
 * second channel to reply on if WhatsApp is inconvenient.
 *
 * @param {{name: string, email?: string, message: string}} details
 * @returns {string}
 */
export function buildContactMessage({ name, email = '', message }) {
  const lines = [
    `Hello ${SITE.name},`,
    '',
    message,
    '',
    `— ${name}`,
  ]

  if (email) lines.push(email)

  return lines.join('\n')
}
