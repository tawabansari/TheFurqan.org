import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseMaster } from '../src/lib/quran-data.mjs';
import { articleSearch } from '../src/lib/article-search.mjs';
import { validateCatalog } from '../src/lib/search-core.mjs';
import { searchCopy } from '../src/data/search-copy.mjs';

const root = new URL('../', import.meta.url);
export async function searchRecords() {
  const surahs = JSON.parse(await fs.readFile(new URL('src/data/surahs.json', root), 'utf8'));
  const verses = parseMaster(await fs.readFile(new URL('src/data/quran-uthmani.txt', root), 'utf8'), surahs);
  const quran = [...verses].map(([ref,text]) => {
    const [chapter,verse] = ref.split(':').map(Number);
    return {id:`quran:${ref}`, entityId:`quran:${ref}`, kind:'quran', lang:'ar', title:ref, text,
      chapter, verse, url:`/ar/${chapter}/#verse-${verse}`, matchSource:'quran', aliases:[], topicIds:[], rootIds:[], published:true};
  });
  const editorial = [];
  for (const lang of Object.keys(searchCopy)) for (const page of ['introduction','methodology']) {
    const source = await fs.readFile(new URL(`src/content/${page}-${lang}.html`, root), 'utf8');
    const title = searchCopy[lang][page === 'introduction' ? 'titleIntro' : 'titleMethod'];
    editorial.push(...articleSearch(source, page, lang, title).records);
  }
  const catalog = validateCatalog(JSON.parse(await fs.readFile(new URL('src/data/search-catalog.json',root), 'utf8')), [...quran,...editorial]);
  return {quran,editorial,catalog,surahs,root:fileURLToPath(root)};
}
