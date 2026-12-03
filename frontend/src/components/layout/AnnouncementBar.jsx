import { Link } from 'react-router-dom'
import Container from '../common/Container'
import { SITE } from '../../config/site'

/**
 * Slim promotional strip above the navigation.
 *
 * Lives in components/layout/ rather than features/home/ because it
 * is site chrome: it renders on every page, exactly like the header
 * and footer. Putting it in the homepage would either hide it
 * elsewhere or force every page to import it.
 *
 * The whole strip is one link — a banner nobody can click is a
 * wasted line of screen on mobile.
 */
export default function AnnouncementBar() {
  const { text, to } = SITE.announcement

  if (!text) return null

  return (
    <div className="bg-charcoal-900 py-2.5">
      <Container width="lg">
        <Link
          to={to}
          className="font-sans text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-cream-50/85 transition-colors hover:text-gold-400"
        >
          {text}
        </Link>
      </Container>
    </div>
  )
}
