/**
 * Mock catalogue — Phase 7 replaces this file's contents with an API
 * response, but the shape below is the contract the UI is built against.
 *
 * ── Why images are URL strings, not imports ──────────────────────
 *   images: ['/images/ring-solitaire.svg']
 *
 * If we wrote `import ring from '../assets/...'` here, the data file
 * would depend on the bundler and could not be read outside a browser.
 * Strings are exactly what FastAPI + Cloudinary will return later:
 *     images: ['https://res.cloudinary.com/.../ring.jpg']
 * So Phase 7 changes the *values*, not the structure — and no
 * component needs editing.
 *
 * Product artwork lives in public/images/ for the same reason: it is
 * referenced by data as a path, served as-is, not processed by Vite.
 * Brand imagery (hero, editorial) stays in src/assets/ because
 * components import those directly.
 *
 * ── Field contract ───────────────────────────────────────────────
 * id          stable unique key for React lists
 * name        display name
 * slug        URL segment: /products/:slug
 * description 1–2 sentence marketing copy
 * price       integer, in SITE.currency (see config/site.js)
 * category    matches a slug in categories.js
 * images      at least one; index 0 is the card/gallery cover
 * featured    true → homepage "Featured products"
 * available   false → shown as "Sold out", still browsable
 * createdAt   ISO date string, used for "Newest" sorting
 */

export const PRODUCTS = [
  {
    id: 'p-001',
    name: 'Aurora Solitaire Ring',
    slug: 'aurora-solitaire-ring',
    description:
      'A single brilliant-cut stone set on a slim polished band. Designed to be worn alone or stacked alongside thinner bands.',
    price: 145000,
    category: 'rings',
    images: ['/images/ring-solitaire.svg'],
    featured: true,
    available: true,
    createdAt: '2026-11-20',
  },
  {
    id: 'p-002',
    name: 'Petite Stacking Bands',
    slug: 'petite-stacking-bands',
    description:
      'Two slender bands — one polished, one set with pavé stones. Sold together so the pairing is perfectly proportioned.',
    price: 78000,
    category: 'rings',
    images: ['/images/ring-stack.svg'],
    featured: false,
    available: true,
    createdAt: '2026-10-12',
  },
  {
    id: 'p-003',
    name: 'Lumière Pearl Pendant',
    slug: 'lumiere-pearl-pendant',
    description:
      'A freshwater pearl suspended from a fine gold chain. The kind of piece that quietly finishes an outfit.',
    price: 120000,
    category: 'necklaces',
    images: ['/images/necklace-pendant.svg'],
    featured: true,
    available: true,
    createdAt: '2026-11-28',
  },
  {
    id: 'p-004',
    name: 'Cascading Layered Necklace',
    slug: 'cascading-layered-necklace',
    description:
      'Two chains in graduated lengths, the longer one finished with a slender bar. Worn layered, it needs no other styling.',
    price: 95000,
    category: 'necklaces',
    images: ['/images/necklace-layered.svg'],
    featured: false,
    available: true,
    createdAt: '2026-09-05',
  },
  {
    id: 'p-005',
    name: 'Classic Gold Hoops',
    slug: 'classic-gold-hoops',
    description:
      'Medium hoops with a softly rounded profile and a comfortable weight. An everyday pair you will reach for constantly.',
    price: 52000,
    category: 'earrings',
    images: ['/images/earrings-hoops.svg'],
    featured: true,
    available: true,
    createdAt: '2026-11-02',
  },
  {
    id: 'p-006',
    name: 'Pearl Drop Earrings',
    slug: 'pearl-drop-earrings',
    description:
      'A single pearl suspended from a fine curved wire. Elegant enough for an event, light enough to forget you are wearing them.',
    price: 68000,
    category: 'earrings',
    images: ['/images/earrings-drop.svg'],
    featured: false,
    available: false,
    createdAt: '2026-08-18',
  },
  {
    id: 'p-007',
    name: 'Fine Chain Bracelet',
    slug: 'fine-chain-bracelet',
    description:
      'A delicate chain finished with a small circular clasp. Layer it with a watch or wear it on its own.',
    price: 72000,
    category: 'bracelets',
    images: ['/images/bracelet-chain.svg'],
    featured: false,
    available: true,
    createdAt: '2026-10-30',
  },
  {
    id: 'p-008',
    name: 'Sculpted Bangle',
    slug: 'sculpted-bangle',
    description:
      'A solid bangle with a mirror polish and a gently domed profile. Substantial without feeling heavy.',
    price: 135000,
    category: 'bracelets',
    images: ['/images/bracelet-bangle.svg'],
    featured: true,
    available: true,
    createdAt: '2026-12-01',
  },
  {
    id: 'p-009',
    name: 'Star Charm Anklet',
    slug: 'star-charm-anklet',
    description:
      'A fine chain carrying a single star charm. Adjustable length, finished to sit just above the ankle.',
    price: 45000,
    category: 'anklets',
    images: ['/images/anklet-charm.svg'],
    featured: false,
    available: true,
    createdAt: '2026-07-22',
  },
  {
    id: 'p-010',
    name: 'Bridal Pearl Set',
    slug: 'bridal-pearl-set',
    description:
      'A matched necklace, pair of drop earrings and slim band, presented together for a wedding day or anniversary.',
    price: 245000,
    category: 'sets',
    // A set legitimately contains several pieces, so its gallery has
    // more than one image — this is what the gallery UI is built for.
    images: [
      '/images/set-bridal.svg',
      '/images/necklace-pendant.svg',
      '/images/earrings-drop.svg',
    ],
    featured: true,
    available: true,
    createdAt: '2026-11-15',
  },
]
