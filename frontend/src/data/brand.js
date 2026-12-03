import { Gem, Leaf, BadgeCheck, Droplets, Sparkles, ShieldCheck } from 'lucide-react'

/**
 * Brand narrative content — shared by the homepage (BrandIntro) and
 * the About page.
 *
 * ── Why this lives in data/ and not inside a component ───────────
 * The homepage shows a *summary* of the brand; the About page tells
 * the *full* story. If each component owned its own copy of the
 * values, the two would drift — the site would eventually claim two
 * slightly different things about itself. One source, two renderings.
 *
 * Icons are Lucide components (not strings) so nothing has to map a
 * name back to a component at render time. This file is imported only
 * by components, so unlike mockProducts.js it never needs to run in
 * plain Node.
 */

/** The three values, shown as cards on the homepage and as a list on About. */
export const PILLARS = [
  {
    icon: Gem,
    title: 'Considered design',
    text: 'Clean lines and restrained detail, so a piece works with everything you already wear.',
  },
  {
    icon: Leaf,
    title: 'Quality materials',
    text: 'Carefully chosen metals and pearls, finished to sit comfortably and hold their shine.',
  },
  {
    icon: BadgeCheck,
    title: 'Personal service',
    text: 'Every order is handled by us directly — questions are answered by the people who made it.',
  },
]

/** Full story — About page only. */
export const STORY = {
  lead: 'EGNA GEMS began with a belief that jewellery should be worn, not saved for later — pieces elegant enough for an occasion and quiet enough for an ordinary Tuesday.',
  paragraphs: [
    'We started with a small table, a handful of designs and a simple test: would we reach for this piece on an ordinary morning? If a design only made sense for a special occasion, it did not earn a place in the collection.',
    'That test still decides everything we make. Chains are chosen to layer without tangling, bands to stack without pinching, and pearls to sit flat against the collarbone rather than roll away from it.',
    'We stay deliberately small. It means the person who answers your question about sizing is the same person who packed your order — and that nothing leaves the studio that we would not wear ourselves.',
  ],
  quote: 'If it stays in the box, it was the wrong piece.',
}

/** Care guidance — universally true advice, not a product claim. */
export const CARE_TIPS = [
  {
    icon: Droplets,
    title: 'Keep it dry',
    text: 'Remove pieces before showering or swimming, and put them on last — after perfume and lotion.',
  },
  {
    icon: Sparkles,
    title: 'Wipe after wearing',
    text: 'A soft, dry cloth removes oils and restores the shine in seconds.',
  },
  {
    icon: ShieldCheck,
    title: 'Store separately',
    text: 'Keep each piece in its own pouch so chains stay untangled and surfaces stay unscratched.',
  },
]
