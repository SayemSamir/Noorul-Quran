import { toBanglaDigits } from './librarySeries';

/**
 * Exact verified count of books inside data/ibook-catalog.json.
 * Keep in sync whenever books are added/removed in data/ibook-catalog.json.
 */
export const CATALOG_BOOK_COUNT = 8654;

export function formatExactCatalogCount(bn: boolean, count = CATALOG_BOOK_COUNT): string {
  const formatted = count.toLocaleString('en-US');
  if (!bn) return formatted;
  return formatted.replace(/[0-9]/g, (d) => toBanglaDigits(Number(d)));
}
