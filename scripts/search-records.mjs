import {createResearch} from '../src/lib/research.mjs';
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
      chapter, verse, url:`/ar/${chapter}/#verse-${verse}`, layer:'arabic', matchSource:'quran', aliases:[], topicIds:[], rootIds:[], published:true};
  });
  const editorial = [];
  for (const lang of Object.keys(searchCopy)) for (const page of ['introduction','methodology']) {
    const source = await fs.readFile(new URL(`src/content/${page}-${lang}.html`, root), 'utf8');
    const title = searchCopy[lang][page === 'introduction' ? 'titleIntro' : 'titleMethod'];
    editorial.push(...articleSearch(source, page, lang, title).records);
  }
  const research = createResearch(JSON.parse(await fs.readFile(new URL('src/data/research/catalog.json', root), 'utf8')), verses);
  for (const r of research.searchDocuments()) {
    const verse = r.verseIds[0];
    const [chapter,number] = (verse || '').split(':');
    const url = r.url || (r.layer === 'translation' ? `/${r.language}/${chapter}/#verse-${number}` : '');
    if (!url.startsWith('/') || url.startsWith('//')) throw Error(`Published research needs a local destination: ${r.id}`);
    editorial.push({...r, lang:r.language, kind:r.layer==='translation'?'translation':r.layer==='reflection'?'commentary':r.kind==='concept'?'term':r.kind,
      title:r.title || verse, url, matchSource:r.layer});
  }
  for(const record of editorial) record.layer ||= 'editorial';
  const relationships = [...new Map([...verses.keys()].flatMap(ref=>research.connections(ref)).map(e=>[e.id,e])).values()];
  const catalog = validateCatalog(JSON.parse(await fs.readFile(new URL('src/data/search-catalog.json',root), 'utf8')), [...quran,...editorial]);
  return {quran,editorial,catalog,relationships,surahs,root:fileURLToPath(root)};
}
