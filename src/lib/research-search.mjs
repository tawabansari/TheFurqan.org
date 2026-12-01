import {normalize, exactPhrase} from './search-core.mjs';

export function rankResearch(records, query, {language='all', preferred='en', kind='', layer='', exact=false, connections=false, entities=[], relationships=[]}={}) {
  const q=normalize(query); if(!q)return [];
  const tokens=q.split(' '), found=new Map();
  const eligible=r=>r.published!==false && (!kind||r.kind===kind) && (!layer||r.layer===layer) && (r.layer==='arabic'||language==='all'||r.lang===language);
  for(const r of records){
    if(!eligible(r))continue;
    const title=normalize(r.title||''), text=normalize(r.text);
    const titleExact=title===q;
    const body=exact?exactPhrase(r.text,query):tokens.every(t=>text.split(' ').includes(t));
    if(body||(!exact&&titleExact))found.set(r.id,{...r,reason:titleExact&&!exact?'title':'text',rank:titleExact&&!exact?4:exactPhrase(r.text,query)?3:2});
  }
  if(connections&&!exact){
    const matched=entities.filter(e=>[...Object.values(e.labels),...Object.values(e.aliases).flat()].some(a=>normalize(a)===q));
    for(const e of matched)for(const r of records)if(eligible(r)&&e.recordIds.includes(r.id)&&!found.has(r.id))found.set(r.id,{...r,reason:e.kind==='root'?'root':'concept',rank:1});
    const seeds=new Set([...found.values()].filter(r=>r.layer==='arabic'&&r.reason==='text').map(r=>`${r.chapter}:${r.verse}`));
    for(const edge of relationships){
      if(!edge.published||edge.status!=='reviewed'||!seeds.has(edge.from))continue;
      const r=records.find(r=>r.id===`quran:${edge.to}`);
      if(r&&eligible(r)&&!found.has(r.id))found.set(r.id,{...r,reason:'connection',connectionReason:edge.reason,rank:0});
    }
  }
  return [...found.values()].sort((a,b)=>b.rank-a.rank || Number(b.lang===preferred)-Number(a.lang===preferred) || a.id.localeCompare(b.id,undefined,{numeric:true}));
}

export async function fetchSearchJSON(url, fetcher=fetch) {
  const response=await fetcher(url,{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Search download failed');
  const data=await response.json();
  if(!data||typeof data!=='object')throw Error('Invalid search data');
  return data;
}
