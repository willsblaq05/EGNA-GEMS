import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { searchProducts, getCategories } from '../../services/productService'
import useAsync from '../../hooks/useAsync'
import usePageTitle from '../../hooks/usePageTitle'
import Container from '../../components/common/Container'
import SectionHeading from '../../components/common/SectionHeading'
import Button from '../../components/common/Button'
import ProductList from '../../components/products/ProductList'
import SearchBar from './SearchBar'
import CategoryFilter from './CategoryFilter'
import SortSelect from './SortSelect'

const PAGE_SIZE = 12
const ALLOWED_SORTS = new Set(['newest', 'price-asc', 'price-desc'])

export default function ShopPage() {
  usePageTitle('Shop')

  const [searchParams, setSearchParams] = useSearchParams()
  const categoryFromUrl = searchParams.get('category') || 'all'
  const query = searchParams.get('query') || ''
  const requestedSort = searchParams.get('sort') || 'newest'
  const sort = ALLOWED_SORTS.has(requestedSort) ? requestedSort : 'newest'
  const parsedOffset = Number.parseInt(searchParams.get('offset') || '0', 10)
  const offset = Number.isFinite(parsedOffset) && parsedOffset > 0 ? parsedOffset : 0

  const { data: categories, loading: categoriesLoading, error: categoriesError } = useAsync(() => getCategories())
  const activeCategory = useMemo(() => {
    if (categoryFromUrl === 'all') return 'all'
    if (!categories) return categoryFromUrl
    return categories.some((category) => category.slug === categoryFromUrl)
      ? categoryFromUrl
      : 'all'
  }, [categoryFromUrl, categories])

  const [debouncedQuery, setDebouncedQuery] = useState(query)
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState({ key: '', data: null, error: null })

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 250)
    return () => window.clearTimeout(timer)
  }, [query])

  const requestKey = JSON.stringify({
    query: debouncedQuery,
    category: activeCategory,
    sort,
    offset,
  })

  useEffect(() => {
    const controller = new AbortController()
    const options = {
      query: debouncedQuery,
      category: activeCategory,
      sort,
      limit: PAGE_SIZE,
      offset,
    }

    searchProducts(options, { signal: controller.signal })
      .then((data) => setResult({ key: requestKey, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ key: requestKey, data: null, error })
      })

    return () => controller.abort()
  }, [activeCategory, debouncedQuery, offset, reloadKey, requestKey, sort])

  function updateParams(change, { replace = false } = {}) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.delete('offset')
      change(next)
      return next
    }, { replace })
  }

  function handleCategoryChange(slug) {
    updateParams((next) => {
      if (slug === 'all') next.delete('category')
      else next.set('category', slug)
    })
  }

  function handleSearchChange(value) {
    updateParams((next) => {
      if (value) next.set('query', value)
      else next.delete('query')
    }, { replace: true })
  }

  function handleSortChange(value) {
    updateParams((next) => {
      if (value === 'newest') next.delete('sort')
      else next.set('sort', value)
    }, { replace: true })
  }

  function clearFilters() {
    setSearchParams({})
  }

  function changePage(nextOffset) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (nextOffset > 0) next.set('offset', String(nextOffset))
      else next.delete('offset')
      return next
    })
  }

  const loading = categoriesLoading || result.key !== requestKey
  const products = result.key === requestKey ? result.data?.items : null
  const total = result.key === requestKey ? result.data?.total || 0 : 0
  const error = result.key === requestKey ? result.error : null
  const hasActiveFilter = query.trim() !== '' || activeCategory !== 'all'
  const pageNumber = Math.floor(offset / PAGE_SIZE) + 1
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <Container width="lg" className="py-14 sm:py-20">
      <SectionHeading
        as="h1"
        eyebrow="Collection"
        title="Shop all pieces"
        description="Every design in the EGNA GEMS catalogue, from everyday studs to matched bridal sets."
      />

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full lg:max-w-sm">
          <SearchBar value={query} onChange={handleSearchChange} />
        </div>
        <SortSelect value={sort} onChange={handleSortChange} />
      </div>

      {categories && (
        <div className="mt-6">
          <CategoryFilter categories={categories} value={activeCategory} onChange={handleCategoryChange} />
        </div>
      )}
      {categoriesError && !categories && (
        <p className="mt-4 text-sm text-charcoal-600" role="status">Category filters are temporarily unavailable.</p>
      )}

      <p aria-live="polite" className="mt-8 font-sans text-xs uppercase tracking-[0.2em] text-charcoal-400">
        {loading ? 'Loading…' : `${total} ${total === 1 ? 'piece' : 'pieces'}`}
      </p>

      <div className="mt-6">
        <ProductList
          products={loading ? null : products || []}
          loading={loading}
          error={error}
          onRetry={() => setReloadKey((key) => key + 1)}
          emptyTitle={hasActiveFilter ? 'No pieces match your search' : 'No products yet'}
          emptyDescription={hasActiveFilter
            ? 'Try a different word, or clear the filters to see everything.'
            : 'New pieces are added regularly — check back soon.'}
          emptyAction={hasActiveFilter
            ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>
            : <Button to="/" variant="secondary">Back to home</Button>}
        />
      </div>

      {!loading && !error && total > 0 && (
        <nav aria-label="Product pages" className="mt-9 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-charcoal-600">Showing {offset + 1}–{Math.min(offset + (products?.length || 0), total)} of {total}</p>
          <div className="flex items-center gap-3">
            <Button variant="secondary" disabled={offset === 0} onClick={() => changePage(Math.max(0, offset - PAGE_SIZE))}>Previous</Button>
            <span className="text-xs text-charcoal-600">Page {pageNumber} of {pageCount}</span>
            <Button variant="secondary" disabled={offset + PAGE_SIZE >= total} onClick={() => changePage(offset + PAGE_SIZE)}>Next</Button>
          </div>
        </nav>
      )}
    </Container>
  )
}
