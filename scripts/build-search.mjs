import fs from 'node:fs/promises';
import path from 'node:path';
import * as pagefind from 'pagefind';
import { searchRecords } from './search-records.mjs';
import { normalize } from '../src/lib/search-core.mjs';

const {quran,editorial,catalog,relationships,root} = await searchRecords();
const output = path.join(root,'public/_search');
await fs.mkdir(output,{recursive:true});
try {
  for (const [name,records] of [['quran',quran],['editorial',editorial]]) {
    const {index,errors} = await pagefind.createIndex();
    if (!index || errors.length) throw Error(errors.join('\n'));
    for (const r of records) {
      const {errors} = await index.addCustomRecord({url:r.url,language:r.lang,content:normalize(r.text),
        meta:{id:r.id,entityId:r.entityId,displayTitle:r.title,text:r.text,lang:r.lang,kind:r.kind,
          chapter:String(r.chapter || ''),verse:String(r.verse || '')}, filters:{kind:[r.kind]}});
      if (errors.length) throw Error(errors.join('\n'));
    }
    const written = await index.writeFiles({outputPath:path.join(output,name)});
    if (written.errors.length) throw Error(written.errors.join('\n'));
    await index.deleteIndex();
  }
  // A lazy phrase corpus avoids stemming changing exact-phrase results.
  await fs.writeFile(path.join(output,'phrases-quran.json'),JSON.stringify(quran.map(r=>[r.chapter,r.verse,r.text])));
  const languages = [...new Set(editorial.map(r => r.lang))];
  for (const lang of languages) {
    await fs.writeFile(path.join(output,`phrases-${lang}.json`),JSON.stringify(editorial.filter(r=>r.lang===lang)));
    const words = new Map();
    for (const r of [...quran,...editorial.filter(r=>r.lang===lang)]) {
      for (const word of new Set(normalize(r.text).split(' '))) if (/^\p{L}{4,24}$/u.test(word)) words.set(word,(words.get(word)||0)+1);
    }
    await fs.writeFile(path.join(output,`vocabulary-${lang}.json`), JSON.stringify([...words].sort((a,b)=>b[1]-a[1]).slice(0,12000)));
  }
  await fs.writeFile(path.join(output,'research-records.json'),JSON.stringify(editorial));
  const activeIds = new Set(catalog.entities.flatMap(e=>e.recordIds));
  await fs.writeFile(path.join(output,'catalog.json'),JSON.stringify({
    ...catalog, relationships, languages, records:[...quran,...editorial].filter(r=>activeIds.has(r.id)),
    availability:Object.fromEntries(languages.map(lang=>[lang,{quran:quran.length,article:editorial.filter(r=>r.lang===lang).length,root:0,term:0,topic:0,commentary:0}]))
  }));
  console.log(`Search ready: ${quran.length} Quran verses and ${editorial.length} editorial passages; ${catalog.entities.length} reviewed concepts.`);
} finally { await pagefind.close(); }
