import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {createVectorDemo,drawVectorCanvas,metrics,vector} from '../assets/vector-demo.js';
const script=(await readFile(new URL('../assets/loader.js',import.meta.url),'utf8')).replace(/^import[^\n]*\n/,'');
function setup(canvasAvailable=true){
  const timers=[],frames=[],classes=new Set(),listeners={},lines=[];
  const context=new Proxy({}, {get:(o,k)=>o[k]??(k==='lineTo'?((...args)=>lines.push(args)):(()=>{})),set:(o,k,v)=>(o[k]=v,true)});
  const overlay={classList:{contains:c=>classes.has(c),add:c=>classes.add(c)},remove(){}};
  const canvas={getContext:()=>canvasAvailable?context:null,getBoundingClientRect:()=>({width:600,height:220})};
  const elements={'vector-loader':overlay,'vl-canvas':canvas,'vl-skip':{addEventListener:(n,f)=>listeners[n]=f}};
  for(const id of ['vl-query','vl-status','vl-distance','vl-cosine','vl-match','vl-credit','vl-progress'])elements[id]={style:{}};
  const window={devicePixelRatio:1,matchMedia:()=>({matches:false}),addEventListener(){},removeEventListener(){}};
  runInNewContext(script,{document:{getElementById:id=>elements[id]},window,createVectorDemo,drawVectorCanvas,
    performance:{now:()=>100},requestAnimationFrame:f=>frames.push(f),setTimeout:(f,ms)=>timers.push({f,ms})});
  return {timers,frames,classes,elements,listeners,lines};
}
test('first frame tolerates an earlier timestamp and types the prompt',()=>{
  const s=setup();assert.doesNotThrow(()=>s.frames.shift()(99));
  assert.equal(s.elements['vl-query'].textContent,'');assert.equal(s.lines.length,0);
  s.frames.shift()(400);assert.ok(s.elements['vl-query'].textContent.length>0);
});
test('arrow starts after typing and metrics describe a match',()=>{
  const s=setup();s.frames.shift()(750);
  assert.equal(s.elements['vl-query'].textContent,'binary tree');assert.equal(s.lines.length,0);
  s.frames.shift()(1000);assert.ok(s.lines.length>0);
  assert.match(s.elements['vl-distance'].textContent,/^\d+\.\d+$/);
  assert.match(s.elements['vl-cosine'].textContent,/^-?\d+\.\d+$/);
  assert.notEqual(s.elements['vl-match'].textContent,'Waiting for query');
});
test('timeout, skip and missing canvas dismiss independently',()=>{
  const s=setup();s.timers.find(t=>t.ms===7600).f();assert.ok(s.classes.has('vl-done'));
  const other=setup();other.listeners.click();assert.ok(other.classes.has('vl-done'));
  assert.ok(setup(false).classes.has('vl-done'));
});
test('hero and loader share deterministic vectors, matches and progressive timing',()=>{
  const demo=createVectorDemo();
  assert.equal(demo.points.length,72);
  assert.equal(demo.frame(0).complete,false);
  const drawn=demo.frame(1000),matched=demo.frame(2400);
  assert.ok(drawn.progress>0&&drawn.progress<1);assert.equal(matched.progress,1);
  assert.ok(Math.abs(drawn.comparison.cosine-Math.cos(drawn.comparison.angle))<1e-10);
  assert.ok(Math.abs(demo.frame(700).comparison.cosine-1)<1e-10);
  assert.deepEqual(drawn.best.metrics,metrics(drawn.v,drawn.best.point.v));
  assert.equal(metrics(vector('same',0),vector('same',0)).distance,0);
  assert.equal(demo.frame(3000).text,'sushi recipes');
  assert.equal(demo.frame(0,true).progress,1);
});
