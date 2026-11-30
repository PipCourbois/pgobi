/**
 * Page addresses: each workspace page can be opened in its own browser tab
 * with a URL like ?page=<page id>.
 */

const PAGE_PARAM = 'page'

/** The page id in a query string, or null if the address names no page */
export function pageIdFromSearch(search: string): string | null {
  return new URLSearchParams(search).get(PAGE_PARAM)
}

/** The query string that opens a page */
export function pageSearch(pageId: string): string {
  return `?${PAGE_PARAM}=${encodeURIComponent(pageId)}`
}
