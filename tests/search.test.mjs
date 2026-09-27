import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { normalize, parseReference, validateCatalog, aliasMatches, excerpt, suggest, exactPhrase } from '../src/lib/search-core.mjs';
import { articleSearch } from '../src/lib/article-search.mjs';
import { searchRecords } from '../scripts/search-records.mjs';
const {surahs,quran,editorial,catalog} = await searchRecords();

test('Arabic/Persian marks and numerals normalize without changing originals',()=>{
  assert.equal(normalize('الرَّحْمَٰنِ'),normalize('الرحمن'));
  assert.equal(normalize('ايمان كافر'),normalize('ایمان کافر'));
  assert.equal(normalize('می‌شود'),normalize('می شود'));
  assert.equal(normalize('۲:۱۰۲'),normalize('٢:١٠٢'));
  const original='A passage about ایمان and عربي words.';
  assert.equal(excerpt(original,'ايمان'),original);
});
test('references accept all numeral sets, chapter names and ranges',()=>{
  for(const value of ['2:102','۲:۱۰۲','٢:١٠٢','2/102','2-102','Baqarah 102','Al-Baqarah verse 102']) {
    const r=parseReference(value,surahs); assert(r?.valid,value); assert.equal(r.chapter,2); assert.equal(r.verse,102);
  }
  assert.equal(parseReference('2:102-104',surahs).end,104);
  for(const value of ['0:1','115:1','2:0','2:287','2:2-1','2:2-0','2:285-287']) assert.equal(parseReference(value,surahs)?.valid,false,value);
  assert.equal(parseReference('reflection',surahs),null);
});
test('aliases can be prepared before content but cannot invent results',()=>{
  const empty={version:1,entities:[{id:'topic:mercy',kind:'topic',labels:{en:'Mercy'},aliases:{fr:['miséricorde']},recordIds:[]}]};
  validateCatalog(empty,[]); assert.deepEqual(aliasMatches('miséricorde',empty,[],'en'),[]);
  const record={id:'future:en',kind:'topic',lang:'en',published:true};
  const linked=structuredClone(empty); linked.entities[0].recordIds=[record.id];
  assert.throws(()=>validateCatalog(linked,[]),/Unpublished/);
  assert.throws(()=>validateCatalog(linked,[{...record,published:false}]),/Unpublished/);
  validateCatalog(linked,[record]); assert.deepEqual(aliasMatches('misericorde',linked,[record],'en'),[record]);
  assert.deepEqual(aliasMatches('misericorde',linked,[record],'fa'),[]);
  assert.deepEqual(catalog.entities,[],'No unreviewed concepts shipped');
});
test('editorial extraction never labels quotation or translation as verse matches',()=>{
  const source='<p id="intro">Our interpretation draws on a careful reading.</p><figure><blockquote>Actual scripture, preserved as supplied.</blockquote><p>Translation supplied by the writer, not Arabic scripture.</p></figure><p>Another reflection about the passage.</p>';
  const first=articleSearch(source,'example','en','Example');
  assert.equal(first.records.length,2); assert.equal(first.records[0].anchor,'intro');
  assert(first.records.every(r=>r.kind==='article'&&r.matchSource==='editorial'));
  assert.deepEqual(articleSearch(first.html,'example','en','Example').records,first.records);
  assert(first.html.includes('Actual scripture, preserved as supplied.'));
});
test('all verses are present once, with exact master display text',async()=>{
  const master=await fs.readFile(new URL('../src/data/quran-uthmani.txt',import.meta.url),'utf8');
  assert.equal(quran.length,6236); assert.equal(new Set(quran.map(r=>r.id)).size,6236);
  for(const r of quran) assert(master.includes(`${r.chapter}|${r.verse}|${r.text}`));
  for(const lang of ['en','fa','ar']) assert(editorial.some(r=>r.lang===lang));
  assert(editorial.every(r=>!r.text.includes('{{quran:')));
});
test('typo suggestions are explicit, original-aware, and conservative for short roots',()=>{
  const words=[['justice',5],['mercy',4],['faith',3]];
  assert.equal(suggest('justcie',words),'justice'); assert.equal(suggest('justice',words),null);
  assert.equal(suggest('ktb',words),null); assert.equal(suggest('xxqqzz',words),null);
});

test('exact phrases preserve word order and complete word boundaries',()=>{
  assert(exactPhrase('بِسمِ اللَّهِ الرَّحمٰنِ الرَّحيمِ قُل هُوَ اللَّهُ أَحَدٌ','قل هو الله احد'));
  assert(!exactPhrase('قل هو الله احد','قل الله هو'));
  assert(!exactPhrase('The righteousness of this action.','righteous'));
  assert(exactPhrase('An act of MERCY.','mercy'));
});
