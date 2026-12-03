/**
 * Product taxonomy — the single definition of every category.
 *
 * Separate from mockProducts.js because categories are structural:
 * they drive the homepage category tiles, the shop filter rail and the
 * breadcrumb on a product page. Deriving them from products would mean
 * a category with zero products silently disappears from navigation.
 *
 * `image` is a URL string, not an import — see mockProducts.js for why.
 */
export const CATEGORIES = [
  {
    slug: 'rings',
    label: 'Rings',
    image: '/images/ring-solitaire.svg',
    blurb: 'Solitaires, bands and everyday stacking pieces.',
  },
  {
    slug: 'necklaces',
    label: 'Necklaces',
    image: '/images/necklace-pendant.svg',
    blurb: 'Delicate chains and layered statement pieces.',
  },
  {
    slug: 'earrings',
    label: 'Earrings',
    image: '/images/earrings-hoops.svg',
    blurb: 'Hoops, studs and pearl drops.',
  },
  {
    slug: 'bracelets',
    label: 'Bracelets',
    image: '/images/bracelet-chain.svg',
    blurb: 'Fine chains and sculpted bangles.',
  },
  {
    slug: 'anklets',
    label: 'Anklets',
    image: '/images/anklet-charm.svg',
    blurb: 'Subtle chains finished with a charm.',
  },
  {
    slug: 'sets',
    label: 'Jewellery Sets',
    image: '/images/set-bridal.svg',
    blurb: 'Matched sets for weddings and gifting.',
  },
]

/** Convenience map: slug → category. Built once at module load. */
export const CATEGORY_BY_SLUG = Object.fromEntries(
  CATEGORIES.map((category) => [category.slug, category]),
)
