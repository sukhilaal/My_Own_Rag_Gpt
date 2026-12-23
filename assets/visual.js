import {WebGLRenderer,Scene,PerspectiveCamera,Group,BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,CanvasTexture,Line,LineBasicMaterial,Mesh,MeshBasicMaterial,ConeGeometry,RingGeometry,SphereGeometry,Vector3,DoubleSide} from '/vendor/three.module.js';
import {createVectorDemo,drawVectorCanvas,projectVector} from './vector-demo.js';

const stage=document.querySelector('.hero-stage'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const demo=createVectorDemo();
let lenis=null;
if(!reduced){
  import('/vendor/lenis.mjs').then(({default:Lenis})=>{
    lenis=new Lenis({duration:1.05,smoothWheel:true,anchors:false});
  }).catch(()=>{});
}
document.querySelectorAll('[data-workspace]').forEach(button=>{
  button.addEventListener('click',()=>{
    const tab=button.dataset.workspace;
    if(tab&&tab!=='workspace')window.switchTab(tab);
    const target=(window.innerWidth<=1000&&(tab==='docs'||tab==='rag'))?document.querySelector('.right-panel'):document.getElementById('workspace');
    const offset=-(document.querySelector('.site-header').getBoundingClientRect().height+12);
    if(lenis)lenis.scrollTo(target,{offset,immediate:reduced});
    else target.scrollIntoView({behavior:reduced?'auto':'smooth'});
  });
});

const query=document.getElementById('hero-query'),match=document.getElementById('hero-match'),similarity=document.getElementById('hero-similarity');
let renderer,scene,camera,field,arrowLine,arrowHead,queryMark,matchMark,fallback,fw=1,fh=1;
let visible=true,targetX=0,targetY=0,heroStarted=null,lastText='',lastTitleCount=-1;
const canvas=document.getElementById('hero-canvas'),fallbackCanvas=document.getElementById('hero-fallback-canvas');
function position(v){const p=projectVector(v);return new Vector3(p.x*2.05,p.y*1.55,p.z);}
function marker(){
  const group=new Group();
  group.add(new Mesh(new SphereGeometry(.045,16,12),new MeshBasicMaterial({color:0xffffff})));
  group.add(new Mesh(new RingGeometry(.075,.092,32),new MeshBasicMaterial({color:0xff812c,side:DoubleSide})));
  return group;
}
function resize(){
  if(renderer&&camera){
    const r=canvas.getBoundingClientRect();
    if(r.width&&r.height){
      renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;
      camera.position.z=camera.aspect<1?5.8:4.8;camera.updateProjectionMatrix();
    }
  }
  if(fallback){
    const r=fallbackCanvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    fw=Math.max(1,r.width);fh=Math.max(1,r.height);fallbackCanvas.width=fw*dpr;fallbackCanvas.height=fh*dpr;
    fallback.setTransform(dpr,0,0,dpr,0,0);
  }
}
try{
  renderer=new WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  scene=new Scene();camera=new PerspectiveCamera(38,1,.1,100);field=new Group();scene.add(field);
  const coords=[];
  demo.points.forEach(p=>{const v=position(p.v);coords.push(v.x,v.y,v.z);});
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(coords,3));
  const dot=document.createElement('canvas');dot.width=32;dot.height=32;
  const ctx=dot.getContext('2d'),gradient=ctx.createRadialGradient(16,16,2,16,16,16);
  gradient.addColorStop(0,'#fff');gradient.addColorStop(.4,'rgba(255,255,255,.95)');gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
  field.add(new Points(geo,new PointsMaterial({color:0xffffff,size:.085,map:new CanvasTexture(dot),transparent:true,depthWrite:false,opacity:.95})));
  const lineGeo=new BufferGeometry();lineGeo.setAttribute('position',new Float32BufferAttribute([0,0,0,0,0,0],3));
  arrowLine=new Line(lineGeo,new LineBasicMaterial({color:0xff812c}));
  arrowHead=new Mesh(new ConeGeometry(.065,.18,18),new MeshBasicMaterial({color:0xff812c}));
  queryMark=marker();matchMark=marker();field.add(arrowLine,arrowHead,queryMark,matchMark);
  arrowLine.visible=arrowHead.visible=queryMark.visible=matchMark.visible=false;
  stage.classList.add('is-ready');
}catch(_){
  renderer=null;stage.classList.add('use-canvas');fallback=fallbackCanvas.getContext('2d');
}
resize();new ResizeObserver(resize).observe(stage);
stage.addEventListener('pointermove',e=>{
  const r=stage.getBoundingClientRect();targetX=(e.clientY-r.top-r.height/2)/r.height*.16;targetY=(e.clientX-r.left-r.width/2)/r.width*.22;
});
stage.addEventListener('pointerleave',()=>{targetX=0;targetY=0;});
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}).observe(stage);

function startHero(){
  if(heroStarted!==null)return;
  heroStarted=performance.now();
  if(!reduced)document.getElementById('hero-title').classList.add('is-typing');
}
const loader=document.getElementById('vector-loader');
if(loader&&!loader.classList.contains('vl-done')){
  const observer=new MutationObserver(()=>{
    if(loader.classList.contains('vl-done')||!loader.isConnected){observer.disconnect();startHero();}
  });
  observer.observe(loader,{attributes:true,attributeFilter:['class']});
  setTimeout(()=>{observer.disconnect();startHero();},8500);
}else startHero();

function tick(time){
  if(lenis)lenis.raf(time);
  if(heroStarted!==null){
    const elapsed=Math.max(0,time-heroStarted),frame=demo.frame(elapsed,reduced);
    if(!reduced){
      const one='Explore your',two='vector space.',count=Math.floor(elapsed/42);
      if(count!==lastTitleCount&&count<=one.length+two.length+15){
        document.getElementById('hero-line-one').textContent=one.slice(0,count);
        document.getElementById('hero-line-two').textContent=two.slice(0,Math.max(0,count-one.length-3));
        if(count>one.length+two.length+14)document.getElementById('hero-title').classList.remove('is-typing');
        lastTitleCount=count;
      }
    }
    if(frame.typed!==lastText){
      query.textContent=frame.typed;match.textContent=frame.complete?'Match: '+frame.best.point.word:'Typing query';
      similarity.textContent=frame.complete?'cos '+frame.best.metrics.cosine.toFixed(3)+' · d '+frame.best.metrics.distance.toFixed(2):'—';lastText=frame.typed;
    }
    if(visible&&renderer){
      field.rotation.x+=(targetX-field.rotation.x)*.05;field.rotation.y+=(targetY-field.rotation.y)*.05;
      queryMark.visible=frame.complete;matchMark.visible=frame.complete&&frame.progress>.75;
      arrowLine.visible=arrowHead.visible=frame.complete&&frame.progress>0;
      if(frame.complete){
        const a=position(frame.v),b=position(frame.best.point.v),direction=b.clone().sub(a).normalize();
        queryMark.position.copy(a);matchMark.position.copy(b);
        if(frame.progress>0){
          const gap=Math.min(.1,a.distanceTo(b)*.18),from=a.clone().addScaledVector(direction,gap),end=b.clone().addScaledVector(direction,-gap);
          const tip=from.clone().lerp(end,frame.progress);
          const attr=arrowLine.geometry.getAttribute('position');
          attr.setXYZ(0,from.x,from.y,from.z);attr.setXYZ(1,tip.x,tip.y,tip.z);attr.needsUpdate=true;
          arrowLine.geometry.computeBoundingSphere();
          arrowHead.position.copy(tip).addScaledVector(direction,-.08);
          arrowHead.quaternion.setFromUnitVectors(new Vector3(0,1,0),direction);
          arrowHead.visible=frame.progress>.08;
        }
      }
      renderer.render(scene,camera);
    }else if(visible&&fallback)drawVectorCanvas(fallback,fw,fh,demo.points,frame);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
