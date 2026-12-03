/**
 * Site-wide configuration — the ONLY place brand and contact data live.
 *
 * Nothing else in the app may hardcode a phone number, email or brand
 * name. Change a value here and it updates everywhere at once, which is
 * exactly what you asked for.
 *
 * ⚠️ PLACEHOLDER VALUES — replace before launch.
 */

export const SITE = {
  name: 'EGNA GEMS',
  tagline: 'Accessories & Jewellery',
  description:
    'Elegant accessories and jewellery, crafted to be worn every day.',

  /**
   * WhatsApp contact.
   *
   * `e164` is the international format without "+" or spaces —
   * it is what wa.me requires: https://wa.me/<e164>
   *
   * TODO: replace with the real business number.
   *   Nigeria example: 2348012345678  (drops the leading 0 of 0801...)
   *   US example:      15551234567
   */
  whatsapp: {
    e164: '2348000000000',
    display: '+234 800 000 0000',
  },

  /** TODO: replace with the real address. */
  email: 'hello@egnagems.com',

  address: 'Lagos, Nigeria',

  /**
   * Slim strip above the navigation on every page.
   * TODO: replace with a real promotion when there is one.
   */
  announcement: {
    text: 'New arrivals — shop the latest pieces',
    to: '/shop',
  },

  /** Business hours shown on the contact page. */
  hours: 'Mon – Sat, 9:00 – 18:00',

  /**
   * Money formatting. Drives every price on the site — change the
   * code here and all prices reformat, no component edits needed.
   * `NGN` renders as "₦85,000" via Intl.NumberFormat.
   */
  currency: { code: 'NGN', locale: 'en-NG' },
}
