import usePageTitle from '../../hooks/usePageTitle'
import HeroSection from './HeroSection'
import FeaturedCategories from './FeaturedCategories'
import FeaturedProducts from './FeaturedProducts'
import EditorialSection from './EditorialSection'
import BrandIntro from './BrandIntro'
import WhatsAppCta from '../../components/sections/WhatsAppCta'

/**
 * Homepage.
 *
 * Deliberately a pure composition: it imports sections and places
 * them in order, and contains no data fetching, no state and no
 * markup of its own. That is what keeps it readable when a section
 * is reordered, replaced or removed.
 *
 * The navigation bar and footer are NOT here — they come from
 * AppShell, which wraps every route.
 *
 * Section order:
 *   1. Announcement bar  → AppShell (site chrome, all pages)
 *   2. Navigation bar    → AppShell
 *   3. Hero
 *   4. Featured categories
 *   5. Featured products
 *   6. Editorial
 *   7. Brand introduction
 *   8. WhatsApp / contact CTA
 *   9. Footer            → AppShell
 */
export default function HomePage() {
  // Empty title → "EGNA GEMS" (see usePageTitle).
  usePageTitle('')

  return (
    <>
      <HeroSection />
      <FeaturedCategories />
      <FeaturedProducts />
      <EditorialSection />
      <BrandIntro />
      <WhatsAppCta />
    </>
  )
}
