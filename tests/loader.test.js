import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('<script>',html.indexOf('<div id="vector-loader"'))+8;
const script=html.slice(start,html.indexOf('</script>',start));
function setup(canvasAvailable=true){
  const timers=[],frames=[],classes=new Set(),listeners={};
  const context=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  const overlay={classList:{contains:c=>classes.has(c),add:c=>classes.add(c)},remove(){}};
  const canvas={getContext:()=>canvasAvailable?context:null,getBoundingClientRect:()=>({width:600,height:220})};
  const elements={'vector-loader':overlay,'vl-canvas':canvas,'vl-skip':{addEventListener:(n,f)=>listeners[n]=f}};
  for(const id of ['vl-distance','vl-cosine','vl-a','vl-b','vl-credit','vl-progress'])elements[id]={style:{}};
  const window={devicePixelRatio:1,matchMedia:()=>({matches:false}),addEventListener(){},removeEventListener(){}};
  runInNewContext(script,{document:{getElementById:id=>elements[id],readyState:'complete'},window,
    performance:{now:()=>100},requestAnimationFrame:f=>frames.push(f),setTimeout:(f,ms)=>timers.push({f,ms})});
  return {timers,frames,classes,elements,listeners};
}
test('first frame can precede script initialization timestamp',()=>{
  const s=setup();assert.doesNotThrow(()=>s.frames.shift()(99));
  assert.match(s.elements['vl-distance'].textContent,/^\d+\.\d+$/);
  assert.match(s.elements['vl-cosine'].textContent,/^-?\d+\.\d+$/);
});
test('timeout and skip dismiss independently of animation frames',()=>{
  const s=setup();s.timers.find(t=>t.ms===5000).f();assert.ok(s.classes.has('vl-done'));
  const other=setup();other.listeners.click();assert.ok(other.classes.has('vl-done'));
});
test('missing canvas context dismisses immediately',()=>{
  const s=setup(false);assert.ok(s.classes.has('vl-done'));
});
