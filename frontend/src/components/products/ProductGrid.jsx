import ProductCard from './ProductCard'

/**
 * Shared grid layout.
 *
 * Exported so <ProductGridSkeleton/> can use the exact same columns —
 * otherwise the skeleton and the real cards would land in different
 * positions and the page would visibly jump when data arrives.
 */
export const PRODUCT_GRID_CLASS =
  'grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4'

/**
 * Responsive product grid.
 *
 * Mobile starts at 2 columns (standard for fashion/jewellery: images
 * stay large enough to read, and the page keeps its rhythm), widening
 * to 3 and then 4 on larger screens.
 *
 * `key={product.id}` — a stable, unique value from the data layer.
 * Never the array index: index keys break when the list is filtered
 * or reordered, causing React to reuse the wrong component state.
 *
 * @param {{ products: object[] }} props
 */
export default function ProductGrid({ products }) {
  if (!products?.length) return null

  return (
    <ul className={PRODUCT_GRID_CLASS}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  )
}
