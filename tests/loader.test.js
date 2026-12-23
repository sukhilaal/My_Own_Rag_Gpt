import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {createVectorDemo,drawVectorCanvas,metrics} from '../assets/vector-demo.js';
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
test('vectors draw sequentially and cosine appears after B starts',()=>{
  const s=setup();s.frames.shift()(750);
  assert.equal(s.elements['vl-query'].textContent,'binary tree');assert.equal(s.lines.length,0);
  s.frames.shift()(1000);assert.ok(s.lines.length>0);assert.equal(s.elements['vl-cosine'].textContent,'—');
  s.frames.shift()(2100);assert.match(s.elements['vl-cosine'].textContent,/^-?\d+\.\d+ · \d+°$/);
});
test('timeout, skip and missing canvas dismiss independently',()=>{
  const s=setup();s.timers.find(t=>t.ms===7600).f();assert.ok(s.classes.has('vl-done'));
  const other=setup();other.listeners.click();assert.ok(other.classes.has('vl-done'));
  assert.ok(setup(false).classes.has('vl-done'));
});
test('scatter pairs change and cosine matches actual projected directions',()=>{
  const demo=createVectorDemo(),aspect=2.5;
  assert.equal(demo.points.length,120);
  const early=demo.frame(900,false,aspect),late=demo.frame(3000,false,aspect),next=demo.frame(3400,false,aspect);
  assert.ok(early.aProgress>0&&early.bProgress===0);
  assert.equal(late.pair.a0.id,late.pair.b0.id);
  assert.equal(new Set([late.pair.a0.id,late.pair.a1.id,late.pair.b1.id]).size,3);
  assert.equal(late.aProgress,1);assert.equal(late.bProgress,1);
  const p=late.pair,a=[(p.a1.x-p.a0.x)*aspect,p.a1.y-p.a0.y],b=[(p.b1.x-p.b0.x)*aspect,p.b1.y-p.b0.y];
  assert.ok(Math.abs(late.cosine-metrics(a,b).cosine)<1e-10);
  assert.notEqual(late.pair.a0.id,next.pair.a0.id);
  assert.ok(Math.abs(late.endB.x-p.b1.x)<1e-10&&Math.abs(late.endB.y-p.b1.y)<1e-10);
  assert.ok(Math.abs(demo.frame(0,true,aspect).cosine-late.cosine)<1e-10);
});
