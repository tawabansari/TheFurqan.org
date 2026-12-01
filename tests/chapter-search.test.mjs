import test from 'node:test';
import assert from 'node:assert/strict';
import {searchChapter} from '../src/lib/chapter-search.mjs';
const surahs=[{number:1,ayahs:7},{number:2,ayahs:286}];
const rows=['قُلْ هُوَ ٱللَّهُ أَحَدٌ','الله نور السماوات','نور على نور'];
test('Chapter search handles diacritics, word order, exact phrases and local references',()=>{
 assert.deepEqual(searchChapter(rows,'الله قل',2,surahs).hits.map(r=>r.v),[1]);
 assert.deepEqual(searchChapter(rows,'الله قل',2,surahs,true).hits,[]);
 assert.deepEqual(searchChapter(rows,'قُل هو الله',2,surahs,true).hits.map(r=>r.v),[1]);
 assert.deepEqual(searchChapter(rows,'۲:۲',2,surahs).hits.map(r=>r.v),[2]);
 assert.deepEqual(searchChapter(rows,'۱-۲',2,surahs).hits.map(r=>r.v),[1,2]);
});
test('Chapter search never follows another chapter reference or corrects it into a text result',()=>{
 const result=searchChapter(rows,'1:1',2,surahs);assert.deepEqual(result.hits,[]);assert.equal(result.outside,true);assert.equal(result.suggestion,null);
});
