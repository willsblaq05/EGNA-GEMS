import { Link } from 'react-router-dom'
import Container from '../components/common/Container'
import Button from '../components/common/Button'
import usePageTitle from '../hooks/usePageTitle'

/**
 * 404 page — the catch-all route (`path: '*'`).
 *
 * Deliberately not a full-screen takeover: the visitor keeps the
 * header and footer so they can navigate away immediately instead of
 * being stranded. One <h1>, two real actions, no dead ends.
 */
export default function NotFoundPage() {
  // Without this the tab would still show the previous page's title —
  // a bookmarked 404 would claim to be, say, "Shop | EGNA GEMS".
  usePageTitle('Page not found')

  return (
    <Container className="flex flex-col items-center py-24 text-center sm:py-32">
      <p
        aria-hidden="true"
        className="font-display text-7xl leading-none text-gold-400 sm:text-9xl"
      >
        404
      </p>

      <h1 className="mt-6 text-3xl sm:text-4xl">Page not found</h1>

      <p className="mt-4 max-w-md font-sans text-sm leading-relaxed text-charcoal-600 sm:text-base">
        The page you're looking for doesn't exist, or the link may be out of
        date.
      </p>

      <div className="mt-9 flex flex-wrap justify-center gap-4">
        <Button to="/">Back to home</Button>
        <Button to="/shop" variant="secondary">
          Browse the shop
        </Button>
      </div>

      <p className="mt-8 font-sans text-xs text-charcoal-400">
        Or visit our{' '}
        <Link
          to="/contact"
          className="text-gold-600 underline underline-offset-4 hover:text-gold-500"
        >
          contact page
        </Link>{' '}
        if you think this is a mistake.
      </p>
    </Container>
  )
}
