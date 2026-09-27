import surahs from '../data/surahs.json';
import { searchCopy } from '../data/search-copy.mjs';
import { normalize, parseReference, verseUrl, excerpt, suggest, aliasMatches, exactPhrase, hasBodyMatch } from '../lib/search-core.mjs';

const lang = document.documentElement.lang;
const c = searchCopy[lang] || searchCopy.en;
const $ = id => document.getElementById(id);
const query = $('query'), status = $('search-status'), results = $('results');
const filterKinds = ['', 'quran', 'root', 'term', 'topic', 'article'];
const format = n => new Intl.NumberFormat(lang,{useGrouping:false,numberingSystem:lang==='fa'?'arabext':lang==='ar'?'arab':'latn'}).format(n);
let filter = '', generation = 0, timer, queue = [], cursor = 0, catalogPromise;
const engines = new Map(), chapters = new Map(), phraseFiles = new Map(), vocabularies = new Map();
const json = async url => { const response = await fetch(url); if (!response.ok) throw Error('Search data unavailable'); return response.json(); };
function catalog() {
  return catalogPromise ||= json('/_search/catalog.json').catch(error=>{catalogPromise=null;throw error;});
}
function chapter(number) {
  if (!chapters.has(number)) chapters.set(number,json(`/data/quran/${number}.json`).catch(error=>{chapters.delete(number);throw error;}));
  return chapters.get(number);
}
async function phrases(name) {
  if (!phraseFiles.has(name)) phraseFiles.set(name,json(`/_search/phrases-${name}.json`).then(rows=>name==='quran' ? rows.map(([chapter,verse,text])=>({kind:'quran',lang:'ar',chapter,verse,text})) : rows).catch(error=>{phraseFiles.delete(name);throw error;}));
  return phraseFiles.get(name);
}
async function engine(name) {
  if (!engines.has(name)) {
    const url = `/_search/${name}/pagefind.js`;
    engines.set(name, import(/* @vite-ignore */ url).then(async pf=>{
      await pf.options({basePath:`/_search/${name}/`,baseUrl:'/'});
      return pf;
    }).catch(error=>{engines.delete(name);throw error;}));
  }
  return engines.get(name);
}
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function card(record, raw, reason = '') {
  const item = element('article', undefined, 'search-result');
  const quran = record.kind === 'quran';
  const label = quran ? c.quran : c.editorial;
  item.append(element('small',label + (reason ? ' · ' + reason : ''),'match-label'));
  const heading = element('h3'), link = element('a');
  if (quran) {
    link.textContent = `${format(record.chapter)}:${format(record.verse)} · ${surahs[record.chapter-1][lang === 'en' ? 'enName' : lang === 'fa' ? 'faName' : 'arName']}`;
    link.href = verseUrl(lang, record.chapter, record.verse);
    link.dataset.verse = `${record.chapter}:${record.verse}`;
  } else {
    const target = new URL(record.url,location.origin);
    if (target.origin !== location.origin) return;
    target.searchParams.set('highlight',raw);
    link.href = target.pathname + target.search + target.hash;
    link.textContent = record.title;
  }
  heading.append(link); item.append(heading);
  const body = element('p', quran ? record.text : excerpt(record.text, raw), quran ? 'quran-result-text' : 'editorial-result-text');
  body.lang = quran ? 'ar' : record.lang; body.dir = body.lang === 'en' ? 'ltr' : 'rtl';
  item.append(body); results.append(item);
}
function syncUrl() {
  const url = new URL(location.href);
  for (const key of ['q','filter','exact']) url.searchParams.delete(key);
  if (query.value.trim()) url.searchParams.set('q',query.value.trim());
  if (filter) url.searchParams.set('filter',filter);
  if ($('search-exact').checked) url.searchParams.set('exact','1');
  history.replaceState(null,'',url.pathname + url.search + url.hash);
}
function setFilter(kind) {
  filter = filterKinds.includes(kind) ? kind : '';
  document.querySelectorAll('[data-filter]').forEach(button=>{ const active = filterKinds[Number(button.dataset.filter)] === filter; button.setAttribute('aria-pressed',String(active)); if(active) query.placeholder=button.dataset.hint; });
}
async function loadMore(token, raw) {
  $('search-more').disabled = true;
  const checkpoint = cursor;
  try {
    const batch = queue.slice(cursor,cursor+8);
    const loaded = await Promise.all(batch.map(result=>result.record ? result.record : result.data().then(r=>({...r.meta,title:r.meta.displayTitle,url:r.url}))));
    if (token !== generation) return;
    loaded.forEach(record=>{
      const normalized = normalize(record.text);
      const literal = normalize(raw).split(' ').every(word=>normalized.includes(word));
      card(record,raw,parseReference(raw,surahs) || literal ? '' : c.approximate);
    });
    cursor += batch.length;
    $('search-more').hidden = cursor >= queue.length;
    $('search-more').textContent = c.more;
  } catch {
    if (token !== generation) return;
    cursor = checkpoint; $('search-more').hidden = false; $('search-more').textContent = c.retry; status.textContent = c.error;
  } finally { if (token === generation) $('search-more').disabled = false; }
}
async function offerCorrection(raw, token) {
  if ($('search-exact').checked || !raw || parseReference(raw,surahs)) return;
  if(!vocabularies.has(lang))vocabularies.set(lang,json(`/_search/vocabulary-${lang}.json`).catch(error=>{vocabularies.delete(lang);throw error;}));
  const vocabulary = await vocabularies.get(lang);
  if (token !== generation) return;
  const proposal = suggest(raw,vocabulary);
  if (!proposal) return;
  const box = $('search-suggestion'); box.replaceChildren(document.createTextNode(c.suggestion+' '));
  const button = element('button',proposal,'secondary'); button.type = 'button';
  button.onclick = ()=>{query.value=proposal; run(); query.focus();}; box.append(button);
}
async function run() {
  const token = ++generation, raw = query.value.trim(), q = normalize(raw);
  syncUrl(); results.replaceChildren(); queue=[]; cursor=0;
  $('search-more').hidden=true; $('search-retry').hidden=true; $('search-suggestion').replaceChildren();
  if (!q) {
    results.removeAttribute('aria-busy'); status.textContent=c.scope;
    if(filter)try { const data=await catalog(); if(token===generation && !data.availability[lang]?.[filter])status.textContent=c.pending; } catch { /* The search can retry when a query is entered. */ }
    return;
  }
  status.textContent=c.searching; results.setAttribute('aria-busy','true');
  try {
    // Direct references intentionally bypass category filtering.
    const reference = parseReference(raw,surahs);
    if (reference) {
      if (!reference.valid) { status.textContent=c.invalid; return; }
      const text = await chapter(reference.chapter); if (token!==generation) return;
      queue = Array.from({length:reference.end-reference.verse+1},(_,i)=>({record:{kind:'quran',lang:'ar',chapter:reference.chapter,verse:reference.verse+i,text:text[reference.verse+i-1]}}));
    } else {
      const data = await catalog(); if (token!==generation) return;
      if (filter && !data.availability[lang]?.[filter]) {status.textContent=c.pending;return;}
      const names = filter === 'quran' ? ['quran'] : filter === 'article' ? ['editorial'] : lang === 'ar' ? ['quran','editorial'] : ['editorial','quran'];
      if ($('search-exact').checked) {
        const sources=await Promise.all(names.map(name=>phrases(name==='quran' ? 'quran' : lang)));
        if(token!==generation)return;
        queue=sources.flat().filter(record=>exactPhrase(record.text,raw)).map(record=>({record}));
      } else {
        const found = await Promise.all(names.map(async name=>(await (await engine(name)).search(q)).results));
        if (token!==generation) return;
        queue = found.flat().filter(hasBodyMatch);
        const aliases = aliasMatches(raw,data,data.records,lang).filter(r=>!filter || r.kind===filter);
        const aliasIds = new Set(aliases.map(r=>r.url));
        queue = [...aliases.map(record=>({record})),...queue.filter(r=>!aliasIds.has(r.url))];
      }
    }
    status.textContent=queue.length ? (queue.length===1 && c.oneResult ? c.oneResult : c.count.replace('{count}',format(queue.length))) : c.empty;
    await loadMore(token,raw);
    if (token===generation) offerCorrection(raw,token).catch(()=>{});
  } catch {
    if (token!==generation) return;
    status.textContent=c.error; $('search-retry').hidden=false;
  } finally { if (token===generation) results.removeAttribute('aria-busy'); }
}
query.addEventListener('input',()=>{++generation;clearTimeout(timer);$('search-more').hidden=true;timer=setTimeout(run,250);});
query.addEventListener('keydown',event=>{if(event.key==='Enter'){clearTimeout(timer);run();}});
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{clearTimeout(timer);setFilter(filterKinds[Number(button.dataset.filter)]);run();}));
$('search-exact').onchange=()=>{clearTimeout(timer);run();};
document.addEventListener('furqan:filter',event=>{clearTimeout(timer);setFilter(event.detail.kind);run();});
$('search-retry').onclick=run;
$('search-more').onclick=()=>loadMore(generation,query.value.trim());

let previewGeneration=0;
document.addEventListener('furqan:preview',async event=>{
  const token=++previewGeneration, [ch,v]=event.detail.reference.split(':').map(Number);
  $('verse-preview-text').textContent=c.loading;
  $('verse-preview-note').textContent=c.noTranslation;
  try {
    const verses=await chapter(ch);
    if(token!==previewGeneration)return;
    $('verse-preview-text').textContent=verses[v-1] || c.invalid;
  } catch {if(token===previewGeneration)$('verse-preview-text').textContent=c.error;}
});

// Preserve a search when switching the interface language, without claiming a translation exists.
document.querySelectorAll('[data-language]').forEach(link=>link.addEventListener('click',()=>{
  const url=new URL(link.href,location.origin), params=new URLSearchParams(location.search);
  for(const key of ['q','filter','exact']) if(params.has(key))url.searchParams.set(key,params.get(key));
  if(/^#verse-\d+$/.test(location.hash) || location.hash==='#approach')url.hash=location.hash; link.href=url.pathname+url.search+url.hash;
}));

const params=new URLSearchParams(location.search);
query.value=params.get('q')||''; setFilter(params.get('filter')||''); $('search-exact').checked=params.get('exact')==='1';
if(query.value){document.querySelector('[data-open="search"]').click();run();}
else status.textContent=c.scope;
if(params.has('highlight') && location.hash){
  const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if(target?.closest('.prose'))target.classList.add('search-passage-match');
}
