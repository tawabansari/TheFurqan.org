// Exercise the published search corpus and verify every published destination.
import {rankResearch} from '../src/lib/research-search.mjs';
import { splitOpening } from '../src/lib/reader.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { parseDocument, DomUtils } from 'htmlparser2';
import { searchRecords } from './search-records.mjs';
import { suggest, exactPhrase } from '../src/lib/search-core.mjs';
const site=path.resolve('dist');
const {quran,editorial,surahs}=await searchRecords();
const master=new Map(quran.map(r=>[r.id,r.text]));
// Exercise exactly the generated JSON and ranking engine used by the browser.
const rows=JSON.parse(await fs.readFile(path.join(site,'_search/phrases-quran.json'),'utf8'));
const corpus=rows.map(([chapter,verse,text])=>({id:`quran:${chapter}:${verse}`,kind:'quran',layer:'arabic',lang:'ar',chapter,verse,text}));
const published=JSON.parse(await fs.readFile(path.join(site,'_search/research-records.json'),'utf8'));
assert.equal(corpus.length,6236);
for(const record of corpus)assert.equal(record.text,master.get(record.id));
assert.deepEqual(published,editorial);
for(const lang of ['en','fa','ar']) {
  for(const [kind,query] of [['quran','الرحمن'],['article',{en:'translation',fa:'ترجمه',ar:'الترجمة'}[lang]]]) {
    const hits=rankResearch([...corpus,...published],query,{language:lang,preferred:lang,kind});
    assert(hits.length>0,`No ${kind} results for ${lang}`);
    for(const hit of hits)assert.equal(hit.lang,kind==='quran'?'ar':lang);
    console.log(`${lang}: ${kind} "${query}" → ${hits.length} results`);
  }
}
assert.deepEqual(rankResearch(corpus,'الرَّحْمَٰنِ').map(r=>r.id),rankResearch(corpus,'الرحمن').map(r=>r.id));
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
