import { useParams } from 'react-router-dom'
import {
  getProductBySlug,
  getRelatedProducts,
} from '../../services/productService'
import useAsync from '../../hooks/useAsync'
import usePageTitle from '../../hooks/usePageTitle'
import Container from '../../components/common/Container'
import Button from '../../components/common/Button'
import ErrorState from '../../components/common/ErrorState'
import SectionHeading from '../../components/common/SectionHeading'
import ProductList from '../../components/products/ProductList'
import ProductGallery from './ProductGallery'
import ProductInfo from './ProductInfo'
import ProductPageSkeleton from './ProductPageSkeleton'

/**
 * `/products/:slug`
 *
 * ── Why there are two components ─────────────────────────────────
 * React Router keeps the same component instance when only the param
 * changes — navigating from one product to a related one would NOT
 * remount this page, so the gallery index and the fetched data would
 * leak across products. Rendering an inner component with
 * `key={product.slug}` forces a clean remount per product: fresh
 * state, fresh fetch, gallery back at image 1.
 *
 * Four states, same discipline as every other data view:
 *   loading → skeleton │ error → retry │ missing → not-found panel
 *   found  → gallery + info + related products
 */
export default function ProductPage() {
  const { slug } = useParams()

  // Key by slug: one product per component instance.
  return <ProductDetail key={slug} slug={slug} />
}

function ProductDetail({ slug }) {
  const {
    data: product,
    loading,
    error,
    reload,
  } = useAsync(() => getProductBySlug(slug))

  // Title updates once the product is known; during loading it stays
  // generic rather than flashing "undefined | EGNA GEMS".
  usePageTitle(product ? product.name : loading ? 'Product' : 'Not found')

  // Related products depend on the resolved product, so they are
  // fetched in a second hook that only runs meaningful work after.
  const {
    data: related,
    loading: relatedLoading,
    error: relatedError,
    reload: reloadRelated,
  } = useAsync(() => (product ? getRelatedProducts(product, 4) : []))

  if (loading) {
    return (
      <Container width="lg" className="py-10 sm:py-14">
        <ProductPageSkeleton />
      </Container>
    )
  }

  if (error) {
    return (
      <Container width="lg" className="py-20">
        <ErrorState
          title="Couldn't load this piece"
          onRetry={reload}
        />
      </Container>
    )
  }

  // Unknown slug: a real, in-page 404 rather than a crash or a blank
  // screen — the router-level NotFoundPage still covers unknown routes.
  if (!product) {
    return (
      <Container width="md" className="py-24 text-center">
        <p className="font-sans text-[0.6875rem] font-medium uppercase tracking-[0.3em] text-gold-600">
          404
        </p>
        <h1 className="mt-4 text-3xl sm:text-4xl">
          We couldn't find that piece
        </h1>
        <p className="mx-auto mt-4 max-w-md font-sans text-sm leading-relaxed text-charcoal-600">
          It may have been renamed or sold out. Browse the full collection
          instead — or message us and we'll help you track it down.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Button to="/shop">Browse the collection</Button>
          <Button to="/contact" variant="secondary">
            Contact us
          </Button>
        </div>
      </Container>
    )
  }

  return (
    <>
      <Container width="lg" className="py-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Gallery keyed by slug too: moving between products
              resets it to the first image. */}
          <ProductGallery key={product.slug} images={product.images} name={product.name} />
          <ProductInfo product={product} />
        </div>
      </Container>

      {/* --- Related --- */}
      <section className="border-t border-charcoal-900/10 bg-cream-50 py-16 sm:py-20">
        <Container width="lg">
          <SectionHeading
            align="left"
            eyebrow="You may also like"
            title="More from this category"
          />

          <div className="mt-10">
            <ProductList
              products={related}
              loading={relatedLoading}
              error={relatedError}
              onRetry={reloadRelated}
              skeletonCount={4}
              emptyTitle="Nothing else here yet"
              emptyDescription="This is the only piece in its category so far."
              emptyAction={
                <Button to="/shop" variant="secondary">
                  Browse everything
                </Button>
              }
            />
          </div>
        </Container>
      </section>
    </>
  )
}
