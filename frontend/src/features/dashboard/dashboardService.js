import { apiRequest } from '../../services/api/client'

function productQuery(parameters = {}) {
  const query = new URLSearchParams(parameters)
  return apiRequest(`/products?${query.toString()}`)
}

/** Load only metrics the existing catalogue endpoints can report accurately. */
export async function getDashboardOverview() {
  const [allProducts, availableProducts, featuredProducts, categories, latestProducts] =
    await Promise.all([
      productQuery({ limit: '1' }),
      productQuery({ limit: '1', available: 'true' }),
      productQuery({ limit: '1', featured: 'true' }),
      apiRequest('/categories'),
      productQuery({ limit: '5', sort: 'newest' }),
    ])

  return {
    totalProducts: allProducts.total,
    availableProducts: availableProducts.total,
    featuredProducts: featuredProducts.total,
    categories: categories.length,
    latestProducts: latestProducts.items,
  }
}
