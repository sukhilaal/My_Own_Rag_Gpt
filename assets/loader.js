import {createVectorDemo,drawVectorCanvas} from './vector-demo.js';
function startLoader(){
  const overlay=document.getElementById('vector-loader');
  if(!overlay)return;
  const canvas=document.getElementById('vl-canvas');
  let finished=false,width=1,height=1;
  function dismiss(){
    if(finished)return;
    finished=true;overlay.classList.add('vl-done');
    window.removeEventListener('resize',resize);
    setTimeout(()=>overlay.remove(),500);
  }
  setTimeout(dismiss,7600);
  document.getElementById('vl-skip')?.addEventListener('click',dismiss);
  const ctx=canvas?.getContext('2d');
  if(!ctx){dismiss();return;}
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const started=performance.now(),demo=createVectorDemo();
  const el=id=>document.getElementById(id);
  const query=el('vl-query'),status=el('vl-status'),distance=el('vl-distance'),cosine=el('vl-cosine');
  const match=el('vl-match'),credit=el('vl-credit'),progress=el('vl-progress');
  function resize(){
    const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    width=Math.max(1,r.width);height=Math.max(1,r.height);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function draw(now){
    if(finished)return;
    const elapsed=Math.max(0,now-started),frame=demo.frame(elapsed,reduced,width/height);
    query.textContent=frame.typed;
    status.textContent=!frame.complete?'Typing':frame.aProgress<1?'Drawing A':frame.bProgress<1?'Drawing B':'Compared';
    match.textContent=frame.complete?'A: P'+frame.pair.a0.id+' → P'+frame.pair.a1.id+' · B: P'+frame.pair.b0.id+' → P'+frame.pair.b1.id:'Waiting for query';
    distance.textContent=frame.distance!==null?frame.distance.toFixed(3):'—';
    cosine.textContent=frame.cosine!==null?frame.cosine.toFixed(4)+' · '+(frame.angle*180/Math.PI).toFixed(0)+'°':'—';
    credit.textContent='Made By Om Aman'.slice(0,reduced?15:Math.max(0,Math.floor((elapsed-250)/90)));
    progress.style.width=Math.min(100,elapsed/65)+'%';
    drawVectorCanvas(ctx,width,height,demo.points,frame);
    if(elapsed>=(reduced?900:6500)){dismiss();return;}
    requestAnimationFrame(draw);
  }
  window.addEventListener('resize',resize);resize();requestAnimationFrame(draw);
}
if(window.__miniIntroDone)startLoader();
else window.addEventListener('mini-intro-done',startLoader,{once:true});
