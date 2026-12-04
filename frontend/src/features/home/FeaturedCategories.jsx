import { Link } from 'react-router-dom'
import { getCategories } from '../../services/productService'
import useAsync from '../../hooks/useAsync'
import Container from '../../components/common/Container'
import SectionHeading from '../../components/common/SectionHeading'
import LoadingState from '../../components/common/LoadingState'

/**
 * Shop by category.
 *
 * Each tile links to `/shop?category=<slug>` rather than a separate
 * category page. Two reasons: the catalogue stays in one place, and
 * the URL carries the filter — so a category link is shareable,
 * bookmarkable and survives a refresh. The shop reads that parameter.
 */
export default function FeaturedCategories() {
  const { data: categories, loading, error } = useAsync(() => getCategories())

  return (
    <section className="py-16 sm:py-20">
      <Container width="lg">
        <SectionHeading
          eyebrow="Browse"
          title="Shop by category"
          description="Start with the piece you came for — or the one you didn't."
        />

        {loading && <LoadingState label="Loading categories" />}

        {error && !categories && (
          <p className="mt-10 text-center font-sans text-sm text-charcoal-400">
            Categories are unavailable right now.
          </p>
        )}

        {!loading && !error && categories?.length === 0 && (
          <p className="mt-10 text-center font-sans text-sm text-charcoal-400">
            Categories will appear here as soon as the collection is ready.
          </p>
        )}

        {categories?.length > 0 && (
          <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-6">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link
                  to={`/shop?category=${category.slug}`}
                  className="group flex flex-col items-center gap-3 text-center"
                >
                  {/* `block` is required: aspect-ratio does not apply
                      to inline elements, so a bare <span> would collapse. */}
                  <span className="block aspect-square w-full overflow-hidden rounded-sm bg-cream-200">
                    <img
                      src={category.image}
                      alt=""
                      width={800}
                      height={1000}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </span>

                  <span className="font-display text-base text-charcoal-900 transition-colors group-hover:text-gold-600 sm:text-lg">
                    {category.label}
                  </span>

                  {category.blurb && (
                    <span className="line-clamp-2 font-sans text-xs leading-5 text-charcoal-400">
                      {category.blurb}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  )
}
