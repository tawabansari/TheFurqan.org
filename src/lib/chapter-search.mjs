import {normalize, digits, exactPhrase, parseReference, suggest} from './search-core.mjs';
// Scope is applied before matching, ranking, and spelling suggestions.
export function searchChapter(texts, query, chapter, surahs, exact=false) {
 const raw=digits(query).trim(), q=normalize(query);
 if(!q)return {hits:[],suggestion:null};
 let ref=parseReference(raw,surahs);
 if(/^\d+(?:[-–]\d+)?$/.test(raw))ref=parseReference(`${chapter}:${raw}`,surahs);
 if(ref){return {hits:ref.valid&&ref.chapter===chapter?texts.map((text,i)=>({text,v:i+1})).filter(r=>r.v>=ref.verse&&r.v<=ref.end):[],suggestion:null,outside:ref.chapter!==chapter};}
 const tokens=q.split(' ');
 const hits=texts.map((text,i)=>({text,v:i+1})).filter(r=>exact?exactPhrase(r.text,q):tokens.every(t=>normalize(r.text).includes(t))).sort((a,b)=>Number(exactPhrase(b.text,q))-Number(exactPhrase(a.text,q))||a.v-b.v);
 const vocabulary=new Map();for(const text of texts)for(const word of normalize(text).split(' '))vocabulary.set(word,(vocabulary.get(word)||0)+1);
 return {hits,suggestion:hits.length?null:suggest(q,[...vocabulary])};
}
