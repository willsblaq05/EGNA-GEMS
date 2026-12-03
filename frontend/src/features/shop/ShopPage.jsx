import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getProducts, getCategories, filterAndSortProducts } from '../../services/productService'
import useAsync from '../../hooks/useAsync'
import usePageTitle from '../../hooks/usePageTitle'
import Container from '../../components/common/Container'
import SectionHeading from '../../components/common/SectionHeading'
import Button from '../../components/common/Button'
import ProductList from '../../components/products/ProductList'
import SearchBar from './SearchBar'
import CategoryFilter from './CategoryFilter'
import SortSelect from './SortSelect'

/**
 * Shop — search, category filter, sort.
 *
 * ── Data strategy ────────────────────────────────────────────────
 * One fetch (getProducts + getCategories), then all filtering happens
 * client-side in a useMemo. Filtering 10 — or 10,000 — items in memory
 * is microseconds; putting it through an async call + useEffect per
 * keystroke would be a state round-trip for no benefit. If the
 * catalogue ever outgrows the client, filterAndSortProducts moves
 * behind the API and only this page's call site changes.
 *
 * ── Why the category lives in the URL ────────────────────────────
 * Homepage category tiles link to `/shop?category=rings`. Reading it
 * with useSearchParams means the filter is shareable, bookmarkable
 * and survives a refresh — instead of evaporating like component
 * state would. `?query=` and `?sort=` are deliberately NOT in the
 * URL: a search term is transient, and stuffing every control into
 * the address bar makes links unreadable.
 */
export default function ShopPage() {
  usePageTitle('Shop')

  const [searchParams, setSearchParams] = useSearchParams()
  const categoryFromUrl = searchParams.get('category') ?? 'all'

  const {
    data: products,
    loading: productsLoading,
    error: productsError,
    reload,
  } = useAsync(() => getProducts())

  const { data: categories, loading: categoriesLoading } = useAsync(() =>
    getCategories(),
  )

  // Local UI state — search and sort are ephemeral, so component
  // state is right for them (the URL is right for durable state).
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')

  const clearFilters = () => {
    setQuery('')
    setSort('newest')
    setSearchParams({})
  }

  const activeCategory = useMemo(
    () =>
      categoryFromUrl !== 'all' &&
      categories?.some((category) => category.slug === categoryFromUrl)
        ? categoryFromUrl
        : 'all',
    [categoryFromUrl, categories],
  )

  const visible = useMemo(
    () =>
      filterAndSortProducts(products ?? [], {
        query,
        category: activeCategory,
        sort,
      }),
    [products, query, activeCategory, sort],
  )

  const loading = productsLoading || (categoriesLoading && !categories)

  const handleCategoryChange = (slug) => {
    if (slug === 'all') {
      setSearchParams({})
    } else {
      setSearchParams({ category: slug })
    }
  }

  const hasActiveFilter = query.trim() !== '' || activeCategory !== 'all'

  return (
    <Container width="lg" className="py-14 sm:py-20">
      <SectionHeading
        as="h1"
        eyebrow="Collection"
        title="Shop all pieces"
        description="Every design in the EGNA GEMS catalogue, from everyday studs to matched bridal sets."
      />

      {/* --- Toolbar --- */}
      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full lg:max-w-sm">
          <SearchBar value={query} onChange={setQuery} />
        </div>
        <SortSelect value={sort} onChange={setSort} />
      </div>

      {categories && (
        <div className="mt-6">
          <CategoryFilter
            categories={categories}
            value={activeCategory}
            onChange={handleCategoryChange}
            allCount={products?.length ?? null}
          />
        </div>
      )}

      {/* aria-live announces the new count after every keystroke
          without interrupting the screen reader mid-sentence. */}
      <p
        aria-live="polite"
        className="mt-8 font-sans text-xs uppercase tracking-[0.2em] text-charcoal-400"
      >
        {loading
          ? 'Loading…'
          : `${visible.length} ${visible.length === 1 ? 'piece' : 'pieces'}`}
      </p>

      <div className="mt-6">
        <ProductList
          // While loading there is no list yet — pass null (not [])
          // so ProductList shows the skeleton instead of an empty state.
          products={products ? visible : null}
          loading={loading}
          error={productsError}
          onRetry={reload}
          emptyTitle={
            hasActiveFilter ? 'No pieces match your search' : 'No products yet'
          }
          emptyDescription={
            hasActiveFilter
              ? 'Try a different word, or clear the filters to see everything.'
              : 'New pieces are added regularly — check back soon.'
          }
          emptyAction={
            hasActiveFilter ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button to="/" variant="secondary">
                Back to home
              </Button>
            )
          }
        />
      </div>
    </Container>
  )
}
