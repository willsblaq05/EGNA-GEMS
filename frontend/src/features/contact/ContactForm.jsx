import { useRef, useState } from 'react'
import { Send } from 'lucide-react'
import Button from '../../components/common/Button'
import { buildWhatsAppUrl, buildContactMessage } from '../../utils/whatsapp'
import { SITE } from '../../config/site'

/**
 * Enquiry form.
 *
 * ── What it does without a backend ───────────────────────────────
 * Phase 1 has no server to POST to, so a form that "submits" and
 * discards the input would be a button with no action — exactly what
 * your rules forbid. Instead the form validates, composes the message
 * (utils/whatsapp.js) and opens WhatsApp with it pre-filled: the
 * enquiry genuinely reaches the business, and the sender's email is
 * quoted back as a reply channel.
 *
 * Phase 10 can swap the submit body for `fetch('/api/enquiries')`
 * without touching the markup, labels or validation.
 *
 * ── Accessibility ────────────────────────────────────────────────
 * - Every field has a real <label htmlFor> (a placeholder is not one)
 * - Errors are linked with aria-describedby and set aria-invalid, so
 *   a screen reader reads "invalid, Enter your name" with the field
 * - After a failed submit, focus jumps to the first invalid field —
 *   otherwise a keyboard user has to hunt for what went wrong
 * - The outcome is announced through role="status"
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate({ name, email, message }) {
  const errors = {}
  if (!name.trim()) errors.name = 'Please tell us your name.'
  // Email is optional, but a half-typed one is a mistake worth flagging
  // rather than silently sending an unreachable address.
  if (email.trim() && !EMAIL_PATTERN.test(email.trim()))
    errors.email = 'That email address doesn’t look complete.'
  if (!message.trim()) errors.message = 'Please write your message.'
  else if (message.trim().length < 10)
    errors.message = 'A little more detail, please — at least 10 characters.'
  return errors
}

const FIELD_CLASS =
  'w-full rounded-sm border bg-cream-50 px-4 py-3 font-sans text-sm ' +
  'text-charcoal-900 transition-colors placeholder:text-charcoal-400 ' +
  'focus:outline-none'

export default function ContactForm() {
  const [values, setValues] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)
  const nameRef = useRef(null)
  const messageRef = useRef(null)

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }))
    // Clear a field's error as soon as the visitor starts fixing it.
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const found = validate(values)
    setErrors(found)

    if (Object.keys(found).length > 0) {
      // Focus the first problem — in field order, not whichever the
      // object happened to enumerate first.
      if (found.name) nameRef.current?.focus()
      else if (found.email) document.getElementById('contact-email')?.focus()
      else if (found.message) messageRef.current?.focus()
      return
    }

    const url = buildWhatsAppUrl(buildContactMessage(values))
    if (!url) return // no number configured — the note below explains

    // Third argument opts this window out of window.opener access.
    window.open(url, '_blank', 'noopener,noreferrer')
    setSent(true)
  }

  const fieldError = (field) =>
    errors[field] ? (
      <p
        id={`${field}-error`}
        className="mt-1.5 font-sans text-xs text-danger"
      >
        {errors[field]}
      </p>
    ) : null

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div>
        <label
          htmlFor="contact-name"
          className="mb-1.5 block font-sans text-[0.625rem] font-medium uppercase tracking-[0.2em] text-charcoal-400"
        >
          Your name <span aria-hidden="true">*</span>
        </label>
        <input
          ref={nameRef}
          id="contact-name"
          type="text"
          value={values.name}
          onChange={update('name')}
          autoComplete="name"
          aria-required="true"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'contact-name-error' : undefined}
          className={`${FIELD_CLASS} ${
            errors.name ? 'border-danger' : 'border-charcoal-900/15'
          }`}
          placeholder="Amara Okafor"
        />
        {fieldError('name')}
      </div>

      <div>
        <label
          htmlFor="contact-email"
          className="mb-1.5 block font-sans text-[0.625rem] font-medium uppercase tracking-[0.2em] text-charcoal-400"
        >
          Email <span className="text-charcoal-400">(optional)</span>
        </label>
        <input
          id="contact-email"
          type="email"
          value={values.email}
          onChange={update('email')}
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'contact-email-error' : undefined}
          className={`${FIELD_CLASS} ${
            errors.email ? 'border-danger' : 'border-charcoal-900/15'
          }`}
          placeholder="you@example.com"
        />
        {fieldError('email')}
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="mb-1.5 block font-sans text-[0.625rem] font-medium uppercase tracking-[0.2em] text-charcoal-400"
        >
          Message <span aria-hidden="true">*</span>
        </label>
        <textarea
          ref={messageRef}
          id="contact-message"
          rows={5}
          value={values.message}
          onChange={update('message')}
          aria-required="true"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={
            errors.message ? 'contact-message-error' : undefined
          }
          className={`${FIELD_CLASS} resize-y ${
            errors.message ? 'border-danger' : 'border-charcoal-900/15'
          }`}
          placeholder="I'd like to ask about the Aurora Solitaire Ring…"
        />
        {fieldError('message')}
      </div>

      <Button type="submit" size="lg" className="self-start">
        <Send className="h-4 w-4" aria-hidden="true" />
        Send via WhatsApp
      </Button>

      {/* Outcome is announced politely — it must not interrupt a
          screen reader mid-sentence, but it must be heard. */}
      <div role="status" aria-live="polite">
        {sent && (
          <p className="rounded-sm border border-gold-200 bg-cream-100 px-4 py-3 font-sans text-sm text-charcoal-800">
            Your message is ready in WhatsApp — press send to finish. If the
            window didn't open, email us instead at{' '}
            <a
              href={`mailto:${SITE.email}`}
              className="underline underline-offset-4 hover:text-gold-600"
            >
              {SITE.email}
            </a>
            .
          </p>
        )}
      </div>
    </form>
  )
}
