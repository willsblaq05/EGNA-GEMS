import {
  getProducts,
  getProductBySlug,
  getFeaturedProducts,
  getRelatedProducts,
  searchProducts,
  getCategories,
} from './src/services/productService.js'
import { formatPrice, formatDate } from './src/utils/format.js'

let failures = 0
function check(label, condition, detail) {
  const ok = Boolean(condition)
  if (!ok) failures++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` → ${detail}` : ''}`)
}

const products = await getProducts()
check('getProducts returns 10', products.length === 10, products.length)
check(
  'newest first',
  products[0].createdAt >= products[products.length - 1].createdAt,
  `${products[0].name} (${products[0].createdAt})`,
)

const found = await getProductBySlug('aurora-solitaire-ring')
check('getProductBySlug finds existing', found?.id === 'p-001', found?.name)
check('getProductBySlug misses gracefully', (await getProductBySlug('nope')) === undefined)

const featured = await getFeaturedProducts(4)
check('getFeaturedProducts(4) → 4', featured.length === 4, featured.length)
check('featured are flagged', featured.every((p) => p.featured))

const related = await getRelatedProducts(found, 4)
check(
  'related share category, exclude self',
  related.length > 0 && related.every((p) => p.category === 'rings' && p.id !== 'p-001'),
  related.map((p) => p.name).join(', '),
)

const pearl = await searchProducts({ query: 'pearl' })
check('search "pearl" finds matches', pearl.length >= 3, pearl.length)

const rings = await searchProducts({ category: 'rings' })
check('filter rings → 2', rings.length === 2, rings.length)

const cheapest = await searchProducts({ sort: 'price-asc' })
check(
  'price ascending',
  cheapest[0].price <= cheapest[cheapest.length - 1].price,
  `${formatPrice(cheapest[0].price)} → ${formatPrice(cheapest[cheapest.length - 1].price)}`,
)

const newest = await searchProducts({ sort: 'newest' })
check('sort newest', newest[0].createdAt >= newest[newest.length - 1].createdAt, newest[0].createdAt)

const none = await searchProducts({ query: 'zzzznotathing' })
check('no matches → empty array', Array.isArray(none) && none.length === 0, none.length)

const combined = await searchProducts({ query: 'gold', category: 'earrings', sort: 'price-desc' })
check('combined query + category + sort', combined.every((p) => p.category === 'earrings'), combined.length)

const categories = await getCategories()
check('6 categories', categories.length === 6, categories.length)
check(
  'counts sum to product count',
  categories.reduce((sum, c) => sum + c.count, 0) === products.length,
  categories.map((c) => `${c.label}:${c.count}`).join(' '),
)

check('formatPrice NGN', formatPrice(145000) === '₦145,000', formatPrice(145000))
check('formatPrice rejects junk', formatPrice('abc') === '', `"${formatPrice('abc')}"`)
check('formatDate works', formatDate('2026-11-20').includes('2026'), formatDate('2026-11-20'))
check('formatDate rejects junk', formatDate('') === '', `"${formatDate('')}"`)

const mutated = await getProducts()
mutated.pop()
check('callers cannot mutate source', (await getProducts()).length === 10)

const { getCategoryLabel } = await import('./src/services/productService.js')
check('getCategoryLabel known', getCategoryLabel('rings') === 'Rings', getCategoryLabel('rings'))
check('getCategoryLabel unknown falls back', getCategoryLabel('nope') === 'nope', getCategoryLabel('nope'))

const {
  buildWhatsAppUrl,
  normalisePhone,
  buildOrderMessage,
  buildEnquiryMessage,
  buildContactMessage,
} = await import('./src/utils/whatsapp.js')

check(
  'normalisePhone strips formatting',
  normalisePhone('+234 800-000-0000') === '2348000000000',
  normalisePhone('+234 800-000-0000'),
)
check(
  'default URL reads config, no hardcoded number',
  buildWhatsAppUrl() === 'https://wa.me/2348000000000',
  buildWhatsAppUrl(),
)
check(
  'plain message encoded',
  buildWhatsAppUrl('Hello world') ===
    'https://wa.me/2348000000000?text=Hello%20world',
  buildWhatsAppUrl('Hello world'),
)
check('newlines become %0A', buildWhatsAppUrl('a\nb').includes('a%0Ab'))
check('ampersand cannot truncate the param', buildWhatsAppUrl('a&b').includes('a%26b'))
check('missing phone → null (no dead link)', buildWhatsAppUrl('hi', '') === null)

const sample = await getProductBySlug('aurora-solitaire-ring')
const orderMsg = buildOrderMessage(sample, { origin: 'https://egnagems.com' })
check('order message has product name', orderMsg.includes(sample.name))
check('order message has formatted price', orderMsg.includes('₦145,000'))
check('order message has absolute link', orderMsg.includes('https://egnagems.com/products/aurora-solitaire-ring'))
check('order message asks availability', orderMsg.includes('Is it available?'))

const soldOut = await getProductBySlug('pearl-drop-earrings')
check(
  'sold-out wording differs',
  buildOrderMessage(soldOut).includes('back in stock'),
  soldOut.available ? 'AVAILABLE (unexpected)' : 'sold out',
)
check(
  'enquiry message greets by brand',
  buildEnquiryMessage().includes('EGNA GEMS'),
  buildEnquiryMessage().split('\n')[0],
)

const contactMsg = buildContactMessage({
  name: 'Amara',
  email: 'amara@example.com',
  message: 'Is the Aurora ring available in size 18?',
})
check('contact message includes body', contactMsg.includes('Is the Aurora ring available'))
check('contact message signs with name', contactMsg.includes('— Amara'))
check('contact message includes email', contactMsg.includes('amara@example.com'))
check(
  'contact message omits missing email',
  !buildContactMessage({ name: 'Amara', message: 'Hello there' }).includes('@'),
)

const { filterAndSortProducts } = await import(
  './src/services/productService.js'
)
const all = await getProducts()

const fRings = filterAndSortProducts(all, { category: 'rings' })
check('filter category rings → 2', fRings.length === 2, fRings.length)

const fSearch = filterAndSortProducts(all, { query: 'pearl' })
check('filter search pearl → 3', fSearch.length === 3, fSearch.length)

const fPrice = filterAndSortProducts(all, { sort: 'price-asc' })
check(
  'filter sort price-asc',
  fPrice[0].price === 45000 && fPrice.at(-1).price === 245000,
  `${fPrice[0].price} → ${fPrice.at(-1).price}`,
)

const fNone = filterAndSortProducts(all, { query: 'zzzz' })
check('filter no match → []', fNone.length === 0, fNone.length)

const fBadSort = filterAndSortProducts(all, { sort: 'nonsense' })
check('unknown sort falls back to newest', fBadSort.length === 10, fBadSort.length)

const fEmpty = filterAndSortProducts([], { query: 'gold' })
check('empty input → empty output', fEmpty.length === 0, fEmpty.length)

const before = all.length
filterAndSortProducts(all, { sort: 'price-desc' })
check('filter never mutates input', all.length === before, all.length)

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
