// Exercise generated Pagefind/WASM results and verify every published destination.
import { splitOpening } from '../src/lib/reader.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { parseDocument, DomUtils } from 'htmlparser2';
import { searchRecords } from './search-records.mjs';
import { normalize, suggest, exactPhrase, hasBodyMatch } from '../src/lib/search-core.mjs';
const site=path.resolve('dist');
let language=process.argv[2]||'en';
globalThis.document={currentScript:null,querySelector:()=>({getAttribute:()=>language})};
globalThis.fetch=async input=>{
  const url=new URL(String(input),'http://localhost/');
  try {return new Response(await fs.readFile(path.join(site,decodeURIComponent(url.pathname))));}
  catch {return new Response('',{status:404});}
};
const quranEngine=await import(pathToFileURL(path.join(site,'_search/quran/pagefind.js')));
const editorialEngine=await import(pathToFileURL(path.join(site,'_search/editorial/pagefind.js')));
const {quran,editorial,surahs}=await searchRecords();
const master=new Map(quran.map(r=>[r.id,r.text]));
for(const lang of [language]) {
  language=lang;
  for(const [name,engine] of [['quran',quranEngine],['editorial',editorialEngine]]){
    await engine.destroy(); await engine.options({basePath:`http://localhost/_search/${name}/`,baseUrl:'/',noWorker:true});
    const q=name==='quran' ? 'الرحمن' : {en:'translation',fa:'ترجمه',ar:'الترجمة'}[lang];
    const found=await engine.search(normalize(q));
    found.results=found.results.filter(hasBodyMatch);
    assert(found.results.length>0,`No ${name} results on ${lang} interface`);
    const records=await Promise.all(found.results.slice(0,8).map(r=>r.data()));
    for(const r of records){
      assert.equal(r.meta.lang,name==='quran'?'ar':lang);
      assert.equal(r.meta.kind,name==='quran'?'quran':'article');
      if(name==='quran')assert.equal(r.meta.text,master.get(r.meta.id));
    }
    if(lang==='en' && name==='editorial') {
      const matches=await Promise.all(found.results.map(r=>r.data()));
      for(const match of matches) assert(normalize(match.meta.text).includes('translation'), 'Guide title must not match a paragraph without the searched word');
    }
    console.log(`${lang}: ${name} "${q}" → ${found.results.length} results`);
  }
  const marked=await quranEngine.search(normalize('الرَّحْمَٰنِ'));
  const plain=await quranEngine.search(normalize('الرحمن'));
  assert.deepEqual(marked.results.map(r=>r.id),plain.results.map(r=>r.id));

}
await quranEngine.destroy();await editorialEngine.destroy();
// Changing pages creates a fresh JS context; Pagefind keeps its initial WASM
// language for that context, so exercise other interface languages in fresh processes.
if(process.argv[2])process.exit(0);
for(const lang of ['fa','ar'])execFileSync(process.execPath,[process.argv[1],lang],{stdio:'inherit'});
const phraseRows=JSON.parse(await fs.readFile(path.join(site,'_search/phrases-quran.json'),'utf8'));
const exact=phraseRows.filter(r=>exactPhrase(r[2],'قل هو الله احد'));
assert(exact.some(r=>r[0]===112&&r[1]===1));
assert(!exactPhrase('قل هو الله احد','قل الله هو'));
assert(!exactPhrase('righteousness','righteous'));
const vocabulary=JSON.parse(await fs.readFile(path.join(site,'_search/vocabulary-en.json'),'utf8'));
assert.equal(suggest('transaltion',vocabulary),'translation');
const pages=new Map();
async function doc(url){
  const pathname=new URL(url,'http://localhost/').pathname;
  if(!pages.has(pathname))pages.set(pathname,parseDocument(await fs.readFile(path.join(site,pathname,'index.html'),'utf8')));
  return pages.get(pathname);
}
for(const lang of ['en','fa','ar']) for(const surah of surahs){
  const document=await doc(`/${lang}/${surah.number}/`);
  const nodes=DomUtils.findAll(n=>n.attribs?.id?.startsWith('verse-') && n.name==='section',document.children);
  assert.equal(nodes.length,surah.ayahs);
  for(const node of nodes){
    const v=Number(node.attribs.id.slice(6));
    const p=DomUtils.findOne(n=>n.attribs?.class==='quran-result-text',node.children);
    assert.equal(DomUtils.textContent(p),splitOpening(master.get(`quran:${surah.number}:${v}`),surah.number,v,master.get('quran:1:1')).text);
  }
  const json=JSON.parse(await fs.readFile(path.join(site,`data/quran/${surah.number}.json`),'utf8'));
  assert.equal(json.length,surah.ayahs);
  assert.equal(json[0],splitOpening(master.get(`quran:${surah.number}:1`),surah.number,1,master.get('quran:1:1')).text);
}
for(const record of editorial){
  const document=await doc(record.url);
  const node=DomUtils.findOne(n=>n.attribs?.id===record.anchor,document.children);
  assert(node,`Missing anchor ${record.url}`);
  assert.equal(DomUtils.textContent(node).replace(/\s+/g,' ').trim(),record.text);
}
console.log(`Verified all 18,708 localized verse anchors, 114 preview files, and ${editorial.length} editorial passage links.`);
