import { Link } from 'react-router-dom'
import { Check, Clock } from 'lucide-react'
import { formatPrice, formatDate } from '../../utils/format.js'
import { getCategoryLabel } from '../../services/productService.js'
import WhatsAppButton from '../../components/common/WhatsAppButton'
import { buildOrderMessage } from '../../utils/whatsapp.js'

/**
 * The purchase column: identity, price, availability, description,
 * and the single conversion action.
 *
 * ── Why the WhatsApp message is built here ───────────────────────
 * The message needs this specific product's data, so it can only be
 * composed at this level — but it is built by utils/whatsapp.js,
 * which owns the phone number and the encoding. This file supplies
 * facts; it never touches the number or the URL format.
 *
 * @param {object} product
 */
export default function ProductInfo({ product }) {
  const { name, price, description, category, categoryName, available, createdAt } = product

  const orderMessage = buildOrderMessage(product, {
    // Absolute origin so the link inside the message works even when
    // the merchant reads it on another device.
    origin: typeof window !== 'undefined' ? window.location.origin : '',
  })

  return (
    <div className="flex flex-col gap-6">
      {/* --- Breadcrumb --- */}
      <nav aria-label="Breadcrumb" className="font-sans text-[0.6875rem] uppercase tracking-[0.16em] text-charcoal-400">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/" className="transition-colors hover:text-gold-600">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              to={`/shop?category=${category}`}
              className="transition-colors hover:text-gold-600"
            >
              {getCategoryLabel(category, categoryName)}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-charcoal-600">
            {name}
          </li>
        </ol>
      </nav>

      {/* --- Identity --- */}
      <div className="flex flex-col gap-3">
        <p className="font-sans text-[0.6875rem] font-medium uppercase tracking-[0.3em] text-gold-600">
          {getCategoryLabel(category, categoryName)}
        </p>

        <h1 className="text-3xl leading-[1.12] sm:text-4xl">{name}</h1>

        <p className="font-sans text-xl text-charcoal-900">
          {formatPrice(price)}
        </p>

        {/* Availability is stated honestly, in words — never by
            colour alone, which fails for colour-blind visitors. */}
        <p
          className={[
            'inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5',
            'font-sans text-[0.625rem] font-medium uppercase tracking-[0.16em]',
            available
              ? 'bg-gold-200 text-charcoal-900'
              : 'bg-charcoal-900/5 text-charcoal-600',
          ].join(' ')}
        >
          {available ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {available ? 'In stock' : 'Currently out of stock'}
        </p>
      </div>

      {/* --- Description --- */}
      <div className="border-t border-charcoal-900/10 pt-6">
        <h2 className="font-sans text-[0.625rem] font-medium uppercase tracking-[0.24em] text-charcoal-400">
          Description
        </h2>
        <p className="mt-3 font-sans text-sm leading-relaxed text-charcoal-600 sm:text-base">
          {description}
        </p>
      </div>

      {/* --- Facts --- */}
      <dl className="grid grid-cols-2 gap-4 border-t border-charcoal-900/10 pt-6 font-sans text-sm">
        <div>
          <dt className="text-[0.625rem] uppercase tracking-[0.2em] text-charcoal-400">
            Category
          </dt>
          <dd className="mt-1 text-charcoal-900">
            {getCategoryLabel(category, categoryName)}
          </dd>
        </div>
        <div>
          <dt className="text-[0.625rem] uppercase tracking-[0.2em] text-charcoal-400">
            Added
          </dt>
          <dd className="mt-1 text-charcoal-900">{formatDate(createdAt)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[0.625rem] uppercase tracking-[0.2em] text-charcoal-400">
            Availability
          </dt>
          <dd className="mt-1 text-charcoal-900">
            {available ? 'Ready to ship' : 'Restocking — ask us for the date'}
          </dd>
        </div>
      </dl>

      {/* --- The one conversion action --- */}
      <div className="flex flex-col gap-3 border-t border-charcoal-900/10 pt-6">
        <WhatsAppButton
          message={orderMessage}
          size="lg"
          fullWidth
        >
          {available ? 'Order on WhatsApp' : 'Ask about availability'}
        </WhatsAppButton>

        <p className="font-sans text-xs leading-relaxed text-charcoal-400">
          Send us a message to order — we confirm size, stock and delivery
          personally before anything is paid for.
        </p>
      </div>
    </div>
  )
}
