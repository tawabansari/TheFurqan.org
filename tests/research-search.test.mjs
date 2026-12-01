import test from 'node:test';
import assert from 'node:assert/strict';
import {rankResearch,fetchSearchJSON} from '../src/lib/research-search.mjs';
const records=[
 {id:'a',title:'Mercy',text:'A study',lang:'fa',layer:'editorial',kind:'article',published:true},
 {id:'b',title:'Other',text:'mercy in conduct',lang:'en',layer:'reflection',kind:'commentary',published:true},
 {id:'c',title:'Hidden',text:'mercy',lang:'en',layer:'translation',kind:'translation',published:false},
 {id:'quran:1:1',title:'1:1',chapter:1,verse:1,text:'الرحمن',lang:'ar',layer:'arabic',kind:'quran'},
 {id:'quran:1:2',title:'1:2',chapter:1,verse:2,text:'الحمد',lang:'ar',layer:'arabic',kind:'quran'}
];
test('exact title beats language preference; unpublished content stays excluded',()=>{
 assert.deepEqual(rankResearch(records,'mercy').map(r=>r.id),['a','b']);
 assert.deepEqual(rankResearch(records,'mercy',{language:'en'}).map(r=>r.id),['b']);
 assert.equal(rankResearch(records,'mercy',{layer:'reflection'})[0].id,'b');
});
test('connections are opt in, reviewed, directional and not exact phrase matches',()=>{
 const relationships=[{from:'1:1',to:'1:2',published:true,status:'reviewed',reason:'Context'}];
 assert.equal(rankResearch(records,'الرحمن',{relationships}).length,1);
 assert.equal(rankResearch(records,'الرحمن',{relationships,connections:true})[1].reason,'connection');
 assert.equal(rankResearch(records,'الحمد',{relationships,connections:true}).length,1);
 assert.equal(rankResearch(records,'الرحمن',{relationships,connections:true,exact:true}).length,1);
 assert.equal(rankResearch(records,'الرحمن',{relationships:[{...relationships[0],status:'draft'}],connections:true}).length,1);
});
test('root aliases require explicit registry links and never match arbitrary letters',()=>{
 const entities=[{kind:'root',labels:{ar:'ر ح م'},aliases:{en:['mercy root']},recordIds:['quran:1:1']}];
 assert.equal(rankResearch(records,'ر ح م',{entities}).length,0);
 assert.equal(rankResearch(records,'ر ح م',{entities,connections:true})[0].reason,'root');
});
test('network failure and malformed JSON cannot become empty results',async()=>{
 await assert.rejects(fetchSearchJSON('/x',async()=>new Response('',{status:503})));
 await assert.rejects(fetchSearchJSON('/x',async()=>new Response('not json')));
 assert.deepEqual(await fetchSearchJSON('/x',async()=>new Response('[]')),[]);
});
