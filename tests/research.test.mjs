import test from 'node:test';
import assert from 'node:assert/strict';
import {createResearch} from '../src/lib/research.mjs';
const verses = new Map([['1:1','بسم الله'],['1:2','الحمد لله']]);
const empty = () => ({schemaVersion:1,translations:[],reflections:[],works:[],relationships:[]});
const metadata = {language:'en',author:'Test author',source:'fixture',revision:'1',status:'reviewed',published:true};
test('Arabic remains available without translations or invented reflections',()=>{
 const r=createResearch(empty(),verses);
 assert.deepEqual(r.verse('1:1','fa'),{id:'1:1',arabic:'بسم الله',translation:null,reflections:[]});
 assert.throws(()=>r.verse('2:999','en'),/unknown verse/);
});
test('one translation feeds every reference while commentary stays unchanged',()=>{
 const c=empty();
 c.translations.push({...metadata,id:'translation-en-1-1',verse:'1:1',text:'Revised translation'});
 c.works.push({...metadata,id:'article-a',kind:'article',text:'Independent reasoning',citations:[{verse:'1:1',form:'full'}]});
 c.reflections.push({...metadata,id:'reflection-a',text:'Interpretation',citations:[{verse:'1:1',form:'excerpt',excerpt:'الله'}]});
 const r=createResearch(c,verses);
 assert.equal(r.verse('1:1','en').translation.text,'Revised translation');
 assert.equal(r.referencedBy('1:1')[0].text,'Independent reasoning');
 assert.deepEqual(r.dependencies('1:1'),['article-a','reflection-a']);
 assert.deepEqual(r.searchDocuments().map(x=>x.layer),['translation','reflection','editorial']);
 c.translations.push({...c.translations[0],id:'duplicate'});
 assert.throws(()=>createResearch(c,verses),/multiple current translations/);
});
test('drafts are available for dependency review but never public search',()=>{
 const c=empty();c.works.push({...metadata,id:'draft',kind:'principle',status:'draft',published:false,text:'Unfinished',citations:[{verse:'1:1',form:'full'}]});
 const r=createResearch(c,verses);
 assert.deepEqual(r.dependencies('1:1'),['draft']);
 assert.deepEqual(r.searchDocuments(),[]);assert.deepEqual(r.referencedBy('1:1'),[]);
 c.works[0].published=true;assert.throws(()=>createResearch(c,verses),/draft cannot/);
});
test('quotes must match master and links must target real verses',()=>{
 const c=empty();c.reflections.push({...metadata,id:'r',text:'Commentary',citations:[{verse:'1:1',form:'excerpt',excerpt:'altered'}]});
 assert.throws(()=>createResearch(c,verses),/excerpt differs/);
 c.reflections[0].citations[0]={verse:'99:99',form:'full'};
 assert.throws(()=>createResearch(c,verses),/unknown verse/);
});
test('published interpretation edges need review and retain their direction',()=>{
 const c=empty();c.relationships.push({id:'link',from:'1:1',to:'1:2',type:'complementary-evidence',reason:'Test rationale',source:'fixture',status:'draft',published:true});
 assert.throws(()=>createResearch(c,verses),/unreviewed/);
 Object.assign(c.relationships[0],{status:'reviewed',reviewer:'Editor'});
 const r=createResearch(c,verses);
 assert.equal(r.connections('1:2')[0].from,'1:1');
 const edge=r.connections('1:1')[0];edge.reason='changed';
 assert.equal(r.connections('1:1')[0].reason,'Test rationale');
});
