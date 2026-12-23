import test from 'node:test';
import assert from 'node:assert/strict';
import {heroPhase,VECTOR_DURATION,PIPELINE_DURATION,pipelineStages} from '../assets/pipeline.js';

test('hero completes vector comparison before showing document processing',()=>{
  assert.equal(heroPhase(VECTOR_DURATION-1).kind,'vector');
  for(let i=0;i<5;i++){
    const phase=heroPhase(VECTOR_DURATION+(i+.25)*PIPELINE_DURATION/5);
    assert.equal(phase.kind,'pipeline');
    assert.equal(phase.stage,i);
  }
  assert.deepEqual(pipelineStages.map(s=>s.name),['PDF upload','Chunking','Transformer','Embeddings','Vector index']);
  assert.equal(heroPhase(VECTOR_DURATION+PIPELINE_DURATION).kind,'vector');
});
test('reduced motion displays the completed pipeline',()=>{
  assert.equal(heroPhase(0,true).stage,4);
});
