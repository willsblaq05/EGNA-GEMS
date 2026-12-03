import { Link } from 'react-router-dom'
import { getFeaturedProducts } from '../../services/productService'
import useAsync from '../../hooks/useAsync'
import Container from '../../components/common/Container'
import SectionHeading from '../../components/common/SectionHeading'
import ProductList from '../../components/products/ProductList'

/**
 * Featured products rail.
 *
 * Uses the shared <ProductList/> for the loading / error / empty
 * states, so this section behaves exactly like the shop catalogue.
 */
export default function FeaturedProducts() {
  const { data: products, loading, error, reload } = useAsync(() =>
    getFeaturedProducts(4),
  )

  return (
    <section className="border-y border-charcoal-900/10 bg-cream-50 py-16 sm:py-20">
      <Container width="lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            align="left"
            eyebrow="Selected"
            title="Featured pieces"
            description="The designs we keep coming back to."
          />

          {/* A real destination — not a link that goes nowhere. */}
          <Link
            to="/shop"
            className="shrink-0 self-start font-sans text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-charcoal-600 underline-offset-4 transition-colors hover:text-gold-600 hover:underline sm:self-auto"
          >
            View all →
          </Link>
        </div>

        <div className="mt-10">
          <ProductList
            products={products}
            loading={loading}
            error={error}
            onRetry={reload}
            skeletonCount={4}
            emptyTitle="Nothing featured yet"
            emptyDescription="Check back soon — our selected pieces change regularly."
          />
        </div>
      </Container>
    </section>
  )
}
