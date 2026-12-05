import { useCallback, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Gem, Menu } from 'lucide-react'
import Container from '../common/Container'
import Button from '../common/Button'
import MobileMenu from './MobileMenu'
import { cn } from '../../utils/cn'

/**
 * Site header: wordmark, primary navigation, mobile drawer.
 *
 * The nav link list is module-level (not inside the component) so it
 * does not get recreated on every render — and so the desktop bar and
 * the mobile drawer read from one source instead of two lists that
 * could drift apart.
 */
const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

const MENU_ID = 'mobile-navigation'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const toggleRef = useRef(null)

  // useCallback keeps these functions referentially stable, so the
  // drawer's useEffect does not re-run on every parent render.
  const closeMenu = useCallback(() => {
    setOpen(false)
    // Return focus to the button that opened the menu — otherwise a
    // keyboard user is dropped at the top of the document.
    toggleRef.current?.focus()
  }, [])

  const toggleMenu = useCallback(() => setOpen((value) => !value), [])

  return (
    <header className="sticky top-0 z-30 border-b border-charcoal-900/10 bg-cream-100/90 backdrop-blur-md">
      <Container width="lg" className="flex h-16 items-center justify-between gap-6 sm:h-20">
        {/* --- Wordmark --- */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2"
          aria-label="EGNA GEMS — home"
        >
          <Gem className="h-5 w-5 text-gold-500" aria-hidden="true" />
          <span className="font-display text-lg tracking-[0.18em] text-charcoal-900 sm:text-xl">
            EGNA GEMS
          </span>
        </Link>

        {/* --- Desktop links --- */}
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    cn(
                      'relative py-1 text-[0.8125rem] font-medium uppercase tracking-[0.16em] transition-colors',
                      'after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:transition-colors',
                      isActive
                        ? 'text-charcoal-900 after:bg-gold-500'
                        : 'text-charcoal-600 after:bg-transparent hover:text-charcoal-900',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* --- Desktop CTA + mobile toggle --- */}
        <div className="flex items-center gap-3">
          <Button to="/shop" size="sm" className="hidden sm:inline-flex">
            Shop now
          </Button>

          <button
            ref={toggleRef}
            type="button"
            onClick={toggleMenu}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls={MENU_ID}
            className="rounded-full bg-cream-50 p-2 text-charcoal-900 shadow-sm transition-colors hover:bg-cream-200 md:hidden"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </Container>

      <MobileMenu
        open={open}
        id={MENU_ID}
        links={NAV_LINKS}
        onClose={closeMenu}
      >
        <Button
          to="/shop"
          fullWidth
          onClick={closeMenu}
          style={{ borderRadius: 0 }}
        >
          Shop now
        </Button>
      </MobileMenu>
    </header>
  )
}
