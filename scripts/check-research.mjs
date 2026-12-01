import fs from 'node:fs';
import {parseMaster} from '../src/lib/quran-data.mjs';
import {createResearch} from '../src/lib/research.mjs';
const read = path => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const master = parseMaster(read('../src/data/quran-uthmani.txt'), JSON.parse(read('../src/data/surahs.json')));
const catalog = JSON.parse(read('../src/data/research/catalog.json'));
createResearch(catalog, master);
console.log('Research foundation valid: canonical Arabic and separate translation, reflection, work and relationship records.');
