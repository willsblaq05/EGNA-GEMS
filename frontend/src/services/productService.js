import { PRODUCTS } from '../data/mockProducts.js'
import { CATEGORIES, CATEGORY_BY_SLUG } from '../data/categories.js'

/**
 * ── The data access layer ────────────────────────────────────────
 *
 * NOTHING outside this file may import from data/mockProducts.js or
 * data/categories.js. Components call these functions instead.
 *
 * Why it matters for Phase 7: swapping mock data for FastAPI means
 * editing only the bodies below — turning `return PRODUCTS` into
 * `const res = await fetch('/api/products'); return res.json()`.
 * Every page, card and filter keeps working untouched.
 *
 * ── Why every function is async ──────────────────────────────────
 * A real API is asynchronous. If the mock layer were synchronous,
 * adding `await` later would change every call site and force loading
 * states to be bolted on afterwards. Making them async *now* means
 * the UI is already written for a network — the swap is invisible.
 *
 * All functions return fresh arrays/objects so callers cannot
 * accidentally mutate the source data.
 */

/** Newest first — ISO date strings compare correctly as strings. */
function byNewest(a, b) {
  return b.createdAt.localeCompare(a.createdAt)
}

function byPriceAscending(a, b) {
  return a.price - b.price
}

function byPriceDescending(a, b) {
  return b.price - a.price
}

const SORTERS = {
  newest: byNewest,
  'price-asc': byPriceAscending,
  'price-desc': byPriceDescending,
}

/**
 * Display label for a category slug, with a safe fallback.
 * (Also used by searchProducts for the search haystack.)
 */
function categoryLabel(slug) {
  return CATEGORY_BY_SLUG[slug]?.label ?? slug
}

/**
 * The ONE synchronous function in this layer.
 *
 * Components need a category label while rendering, and awaiting a
 * label would mean a loading state for a value already in memory.
 * It stays here — not in the component — so the "only this file reads
 * data/" rule still holds. If categories ever move behind the API,
 * this function reads from a cached map instead and callers are
 * unaffected.
 *
 * @param {string} slug
 * @returns {string}
 */
export function getCategoryLabel(slug) {
  return categoryLabel(slug)
}

/* ------------------------------------------------------------------
   Products
   ------------------------------------------------------------------ */

/** Every product, newest first. */
export async function getProducts() {
  return [...PRODUCTS].sort(byNewest)
}

/** Single product by URL slug, or `undefined` if it does not exist. */
export async function getProductBySlug(slug) {
  return PRODUCTS.find((product) => product.slug === slug)
}

/** Homepage "Featured products" rail. */
export async function getFeaturedProducts(limit = 4) {
  return PRODUCTS.filter((product) => product.featured)
    .sort(byNewest)
    .slice(0, limit)
}

/** Products from the same category, excluding the current one. */
export async function getRelatedProducts(product, limit = 4) {
  return PRODUCTS.filter(
    (candidate) =>
      candidate.category === product.category && candidate.id !== product.id,
  )
    .sort(byNewest)
    .slice(0, limit)
}

/**
 * The shop's one query: search + category filter + sort, in a single pass.
 *
 * Async because it is the API-shaped entry point — Phase 7 turns its
 * body into `fetch('/api/products?...')` without touching callers.
 *
 * @param {object} [options]
 * @param {string} [options.query='']     free-text search
 * @param {string} [options.category='all'] category slug, or 'all'
 * @param {string} [options.sort='newest']  'newest' | 'price-asc' | 'price-desc'
 * @returns {Promise<Array>} filtered and ordered products
 */
export async function searchProducts(options = {}) {
  return filterAndSortProducts(PRODUCTS, options)
}

/**
 * The SAME logic, but pure and synchronous.
 *
 * ── Why both exist ───────────────────────────────────────────────
 * The shop filters on every keystroke. Sending that through an async
 * function would mean a useEffect + state round-trip per character
 * for work that takes microseconds in memory. So the shop fetches
 * once with getProducts() and re-derives the visible list with this
 * function inside a useMemo.
 *
 * Both paths share one implementation, so search behaviour cannot
 * drift between the two — and if filtering ever moves server-side,
 * only the call site changes.
 *
 * @param {object[]} products
 * @param {object} [options] same shape as searchProducts
 * @returns {Array} a new array; the input is never mutated
 */
export function filterAndSortProducts(
  products,
  { query = '', category = 'all', sort = 'newest' } = {},
) {
  const term = query.trim().toLowerCase()

  const filtered = products.filter((product) => {
    const inCategory = category === 'all' || product.category === category
    if (!inCategory) return false
    if (!term) return true

    // Search name, description and category label together, so
    // typing "earrings" finds them even if the word isn't in a
    // product's own description.
    const haystack = [
      product.name,
      product.description,
      categoryLabel(product.category),
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(term)
  })

  const sorter = SORTERS[sort] ?? byNewest
  return [...filtered].sort(sorter)
}

/* ------------------------------------------------------------------
   Categories
   ------------------------------------------------------------------ */

/**
 * Categories with a live product count, so the filter rail can show
 * "Rings (2)" and a zero-count category can be styled honestly.
 */
export async function getCategories() {
  return CATEGORIES.map((category) => ({
    ...category,
    count: PRODUCTS.filter((product) => product.category === category.slug)
      .length,
  }))
}

/** Single category by slug, or `undefined`. */
export async function getCategoryBySlug(slug) {
  return CATEGORY_BY_SLUG[slug]
}
