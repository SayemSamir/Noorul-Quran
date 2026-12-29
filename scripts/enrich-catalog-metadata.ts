import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { enrichBookRuntime, LIBRARY_CATEGORIES_25 } from '../src/lib/libraryTaxonomy';
import type { LibraryBook } from '../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CATALOG_PATH = path.resolve(__dirname, '../data/ibook-catalog.json');

function main() {
  const raw = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8')) as LibraryBook[];
  const counts = new Map<string, number>();
  let withAuthor = 0;
  let withPub = 0;
  let withAlt = 0;

  const enriched = raw.map((entry) => {
    const out = enrichBookRuntime(entry);
    if (out.category25) {
      counts.set(out.category25, (counts.get(out.category25) || 0) + 1);
    }
    if (out.author) withAuthor++;
    if (out.publisher) withPub++;
    if (out.altTitle) withAlt++;
    return out;
  });

  fs.writeFileSync(CATALOG_PATH, JSON.stringify(enriched) + '\n', 'utf8');
  console.log(`[enrich] Processed ${enriched.length} books: author=${withAuthor}, publisher=${withPub}, altTitle=${withAlt}`);
  for (const cat of LIBRARY_CATEGORIES_25) {
    console.log(`  ${String(cat.number).padStart(2, '0')}. ${cat.labelBn} (${cat.id}): ${counts.get(cat.id) || 0}`);
  }
}

main();
