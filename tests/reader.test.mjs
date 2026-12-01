import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseMaster} from '../src/lib/quran-data.mjs';
import {splitOpening,digits} from '../src/lib/reader.mjs';
const surahs=JSON.parse(readFileSync(new URL('../src/data/surahs.json',import.meta.url)));
const verses=parseMaster(readFileSync(new URL('../src/data/quran-uthmani.txt',import.meta.url),'utf8'),surahs);
test('Opening is separated losslessly in all 112 applicable chapters',()=>{const b=verses.get('1:1');for(const s of surahs){const raw=verses.get(`${s.number}:1`);const result=splitOpening(raw,s.number,1,b);if(s.number===1||s.number===9){assert.equal(result.opening,'');assert.equal(result.text,raw)}else{assert.ok([b,b.replace('بِسْمِ','بِّسْمِ')].includes(result.opening));assert.equal(result.opening+' '+result.text,raw)}}});
test('Interior basmala and all nonopening verses remain unchanged',()=>{for(const [ref,text] of verses){const [ch,v]=ref.split(':').map(Number);if(v!==1)assert.equal(splitOpening(text,ch,v,verses.get('1:1')).text,text)}});
test('Persian and Arabic reference digits',()=>{assert.equal(digits('۲:۲۵۵'),'2:255');assert.equal(digits('٢:٢٥٥'),'2:255')});

import {resolveReaderVerse} from '../src/lib/reader.mjs';
test('Out-of-range verse entries choose the last verse of the selected chapter',()=>{assert.equal(resolveReaderVerse(999,286),286);assert.equal(resolveReaderVerse(8,7),7);assert.equal(resolveReaderVerse(0,7),7);assert.equal(resolveReaderVerse(-1,7),7);assert.equal(resolveReaderVerse(4,7),4);assert.equal(resolveReaderVerse(1.5,7),null)});
