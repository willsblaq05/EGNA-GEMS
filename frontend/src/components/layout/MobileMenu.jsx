import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
import { cn } from '../../utils/cn'

/**
 * Off-canvas navigation drawer for small screens.
 *
 * Deliberately always mounted and toggled with visibility, rather than
 * conditionally rendered:
 *   - conditional render = no exit animation
 *   - `invisible` removes it from the tab order AND the accessibility
 *     tree, so hidden links can never receive focus (a classic a11y bug)
 *
 * @param {boolean} open
 * @param {string} id        matched by aria-controls on the toggle
 * @param {Array} links      [{ to, label, end }]
 * @param {() => void} onClose  closes and returns focus to the toggle
 * @param {Array} children   optional extra content (e.g. CTA button)
 */
export default function MobileMenu({ open, id, links, onClose, children }) {
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    // Lock background scroll while the drawer covers the page.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)

    // Move focus into the drawer so keyboard users start in the right place.
    panelRef.current?.querySelector('a')?.focus()

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  const visibility = open
    ? 'visible translate-x-0 opacity-100'
    : 'invisible translate-x-full opacity-0'

  return (
    <div className="md:hidden" aria-hidden={!open}>
      {/* Backdrop — click outside to dismiss */}
      <div
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-charcoal-900/40 backdrop-blur-[2px]',
          'transition-opacity duration-300',
          open ? 'visible opacity-100' : 'invisible opacity-0',
        )}
      />

      {/* Drawer */}
      <aside
        ref={panelRef}
        id={id}
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex w-[85vw] max-w-sm flex-col',
          'shadow-lift transition-all duration-300 ease-out',
          visibility,
        )}
        style={{ backgroundColor: '#fdfbf7' }}
      >
        <div className="flex items-center justify-between border-b border-charcoal-900/10 px-5 py-4">
          <span className="font-display text-lg tracking-[0.16em] text-charcoal-900">
            Menu
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-full p-2 text-charcoal-600 transition-colors hover:bg-cream-200 hover:text-charcoal-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label="Mobile"
          className="flex flex-col bg-[#fdfbf7] px-5 py-4"
          style={{ backgroundColor: '#fdfbf7' }}
        >
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'border-b border-charcoal-900/5 py-4 font-display text-2xl transition-colors',
                  isActive
                    ? 'text-gold-600'
                    : 'text-charcoal-900 hover:text-gold-600',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {children && (
          <div className="mt-auto border-t border-charcoal-900/10 px-5 pb-8 pt-5">
            {children}
          </div>
        )}
      </aside>
    </div>
  )
}
