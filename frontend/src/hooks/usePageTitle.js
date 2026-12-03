import { useEffect } from 'react'
import { SITE } from '../config/site.js'

/**
 * Sets `document.title` for the current page.
 *
 * Descriptive titles matter: they are what appears in the browser tab,
 * in search results, and when a user bookmarks or shares the page.
 *
 * Each page calls it once — titles are never hardcoded in index.html
 * beyond the default, because a single-page app has many "pages"
 * sharing one HTML file.
 *
 * @param {string} title  e.g. "Shop" → "Shop | EGNA GEMS"
 */
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE.name}` : SITE.name
  }, [title])
}
