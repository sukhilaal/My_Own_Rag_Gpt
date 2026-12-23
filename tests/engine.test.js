import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {VectorDB,HNSW,distance,chunkText} from '../lib/engine.js';
import {createService} from '../lib/service.js';
import {createAI} from '../lib/ai.js';
const demo=JSON.parse((await readFile(new URL('../lib/demo.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
const dispatch=createService(demo,createAI({}));
test('demo algorithms and metrics return matching neighbors',()=>{
  assert.equal(demo.length,20);
  const db=new VectorDB(demo),q=demo[0].embedding;
  for(const metric of ['cosine','euclidean','manhattan']){
    for(const algo of ['hnsw','kdtree','bruteforce']){
      const out=db.search(q,3,metric,algo);assert.equal(out.results.length,3);assert.equal(out.results[0].id,1);
    }
  }
  assert.equal(new HNSW(demo).info().nodeCount,20);
  assert.ok(Math.abs(distance(q,q))<1e-9);
});
test('vector mutations and validation',async()=>{
  const added=await dispatch('/insert','POST',{metadata:'Example',category:'test',embedding:demo[0].embedding});
  assert.equal(added.state.items.length,21);
  const deleted=await dispatch('/delete/'+added.data.id,'DELETE',{},added.state);
  assert.equal(deleted.state.items.length,20);
  assert.equal((await dispatch('/insert','POST',{metadata:'bad',embedding:[1]})).status,400);
});
test('document chunking, retrieval, answer and deletion',async()=>{
  assert.equal(chunkText(Array(251).fill('word').join(' ')).length,2);
  const added=await dispatch('/doc/insert','POST',{title:'Notes',text:'Dynamic programming stores results of overlapping subproblems.'});
  assert.equal(added.data.dims,768);
  const answer=await dispatch('/doc/ask','POST',{question:'What does dynamic programming store?',k:3},added.state);
  assert.equal(answer.data.contexts.length,1);assert.match(answer.data.answer,/overlapping subproblems/);
  const deleted=await dispatch('/doc/delete/'+added.data.ids[0],'DELETE',{},added.state);
  assert.equal(deleted.state.docs.length,0);
});
test('search, benchmark and status endpoints',async()=>{
  const v=demo[1].embedding.join(',');
  assert.equal((await dispatch('/search?v='+v,'GET')).data.results[0].id,2);
  assert.equal((await dispatch('/benchmark?v='+v,'GET')).data.itemCount,20);
  assert.equal((await dispatch('/status','GET')).data.provider,'local');
});
