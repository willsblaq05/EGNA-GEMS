import { MessageCircle } from 'lucide-react'
import Button from './Button'
import { buildWhatsAppUrl } from '../../utils/whatsapp'

/**
 * The single WhatsApp call-to-action used across the site.
 *
 * ── Why a component and not an <a> in every page ─────────────────
 * The URL format, encoding, phone number, icon, new-tab behaviour and
 * the not-configured fallback would otherwise be copied (and quietly
 * broken) in half a dozen places.
 *
 * `target="_blank"` keeps the shopper's place on your site — on
 * desktop wa.me opens WhatsApp Web, and losing the product page to it
 * is a poor experience. `rel="noopener noreferrer"` is required
 * whenever `_blank` is used, otherwise the opened page can reach back
 * into this one via `window.opener`.
 *
 * @param {string} [message] pre-filled text; see utils/whatsapp.js
 * @param {React.ReactNode} [children='Order on WhatsApp']
 * @param {'sm'|'md'|'lg'} [size='md']
 * @param {boolean} [fullWidth]
 * @param {string} [className]
 */
export default function WhatsAppButton({
  message,
  children = 'Order on WhatsApp',
  size = 'md',
  fullWidth = false,
  className,
}) {
  const url = buildWhatsAppUrl(message)

  // Misconfigured number: render a disabled control rather than an
  // anchor whose href is empty (which would silently reload the page).
  if (!url) {
    return (
      <Button
        variant="secondary"
        size={size}
        fullWidth={fullWidth}
        className={className}
        disabled
        title="WhatsApp number is not configured yet"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        {children}
      </Button>
    )
  }

  return (
    <Button
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      size={size}
      fullWidth={fullWidth}
      className={className}
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      {children}
    </Button>
  )
}
