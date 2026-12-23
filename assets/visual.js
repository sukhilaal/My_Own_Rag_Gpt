import {WebGLRenderer,Scene,PerspectiveCamera,Group,BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,CanvasTexture,Line,LineBasicMaterial,Mesh,MeshBasicMaterial,ConeGeometry,CylinderGeometry,SphereGeometry,Vector3} from '/vendor/three.module.js';
import {createVectorDemo,drawVectorCanvas} from './vector-demo.js';

const stage=document.querySelector('.hero-stage'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const demo=createVectorDemo();
let lenis=null;
if(!reduced)import('/vendor/lenis.mjs').then(({default:Lenis})=>{
  lenis=new Lenis({duration:1.05,smoothWheel:true,anchors:false});
}).catch(()=>{});
document.querySelectorAll('[data-workspace]').forEach(button=>button.addEventListener('click',()=>{
  const tab=button.dataset.workspace;
  if(tab&&tab!=='workspace')window.switchTab(tab);
  const target=(window.innerWidth<=1000&&(tab==='docs'||tab==='rag'))?document.querySelector('.right-panel'):document.getElementById('workspace');
  const offset=-(document.querySelector('.site-header').getBoundingClientRect().height+12);
  if(lenis)lenis.scrollTo(target,{offset,immediate:reduced});
  else target.scrollIntoView({behavior:reduced?'auto':'smooth'});
}));
const query=document.getElementById('hero-query'),match=document.getElementById('hero-match'),similarity=document.getElementById('hero-similarity');
const canvas=document.getElementById('hero-canvas'),fallbackCanvas=document.getElementById('hero-fallback-canvas');
let renderer,scene,camera,field,arrowA,arrowB,arc,fallback,fw=1,fh=1;
let visible=true,targetX=0,targetY=0,heroStarted=null,lastText='',lastTitleCount=-1;
const up=new Vector3(0,1,0),origin=new Vector3(-.68,-.49,0),length=1.65;
function makeArrow(color){
  const group=new Group(),shaft=new Mesh(new CylinderGeometry(.032,.032,1,16),new MeshBasicMaterial({color}));
  const head=new Mesh(new ConeGeometry(.12,.26,20),new MeshBasicMaterial({color}));
  group.add(shaft,head);group.position.copy(origin);
  return {group,shaft,head};
}
function setArrow(arrow,angle,amount){
  const len=length*amount,direction=new Vector3(Math.cos(angle),Math.sin(angle),0);
  const headLength=Math.min(.26,len*.3),shaftLength=Math.max(.001,len-headLength*.75);
  arrow.group.visible=len>.01;arrow.group.quaternion.setFromUnitVectors(up,direction);
  arrow.shaft.scale.y=shaftLength;arrow.shaft.position.y=shaftLength/2;
  arrow.head.position.y=len-headLength/2;arrow.head.scale.setScalar(Math.min(1,len/.3));
}
function resize(){
  if(renderer&&camera){
    const r=canvas.getBoundingClientRect();
    if(r.width&&r.height){
      renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;
      camera.position.z=camera.aspect<1?6.5:5.6;camera.updateProjectionMatrix();
    }
  }
  if(fallback){
    const r=fallbackCanvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    fw=Math.max(1,r.width);fh=Math.max(1,r.height);fallbackCanvas.width=fw*dpr;fallbackCanvas.height=fh*dpr;
    fallback.setTransform(dpr,0,0,dpr,0,0);
  }
}
try{
  renderer=new WebGLRenderer({canvas,alpha:true,antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  scene=new Scene();camera=new PerspectiveCamera(38,1,.1,100);field=new Group();scene.add(field);
  const coords=[];
  demo.points.forEach(p=>coords.push(p.v[0]*2.1,p.v[1]*1.5,(p.v[8]+p.v[9])*1.2));
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(coords,3));
  const dot=document.createElement('canvas');dot.width=32;dot.height=32;
  const ctx=dot.getContext('2d'),gradient=ctx.createRadialGradient(16,16,2,16,16,16);
  gradient.addColorStop(0,'#fff');gradient.addColorStop(.4,'rgba(255,255,255,.9)');gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
  field.add(new Points(geo,new PointsMaterial({color:0xffffff,size:.045,map:new CanvasTexture(dot),transparent:true,depthWrite:false,opacity:.45})));
  arrowA=makeArrow(0xffc18a);arrowB=makeArrow(0xff7624);field.add(arrowA.group,arrowB.group);
  const originDot=new Mesh(new SphereGeometry(.055,16,12),new MeshBasicMaterial({color:0xffffff}));
  originDot.position.copy(origin);field.add(originDot);
  const arcGeo=new BufferGeometry();
  arcGeo.setAttribute('position',new Float32BufferAttribute(new Float32Array(49*3),3));
  arc=new Line(arcGeo,new LineBasicMaterial({color:0xff9b53}));field.add(arc);
  stage.classList.add('is-ready');
}catch(_){
  renderer=null;stage.classList.add('use-canvas');fallback=fallbackCanvas.getContext('2d');
}
resize();new ResizeObserver(resize).observe(stage);
stage.addEventListener('pointermove',e=>{
  const r=stage.getBoundingClientRect();targetX=(e.clientY-r.top-r.height/2)/r.height*.13;targetY=(e.clientX-r.left-r.width/2)/r.width*.17;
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
      query.textContent=frame.typed;match.textContent=frame.complete?'B target: '+frame.best.point.word:'Typing query';
      lastText=frame.typed;
    }
    if(frame.complete){
      similarity.textContent='cos '+frame.comparison.cosine.toFixed(3)+' · '+(frame.comparison.angle*180/Math.PI).toFixed(0)+'°';
    }else similarity.textContent='—';
    if(visible&&renderer){
      field.rotation.x+=(targetX-field.rotation.x)*.05;field.rotation.y+=(targetY-field.rotation.y)*.05;
      const grow=Math.min(1,frame.progress*4),angle=frame.comparison.angle;
      arrowA.group.visible=arrowB.group.visible=arc.visible=frame.complete&&grow>0;
      if(frame.complete&&grow>0){
        setArrow(arrowA,0,grow);setArrow(arrowB,angle,grow);
        const attr=arc.geometry.getAttribute('position'),radius=.39*grow;
        for(let i=0;i<49;i++){
          const t=angle*i/48;attr.setXYZ(i,origin.x+radius*Math.cos(t),origin.y+radius*Math.sin(t),.01);
        }
        attr.needsUpdate=true;arc.geometry.computeBoundingSphere();
      }
      renderer.render(scene,camera);
    }else if(visible&&fallback)drawVectorCanvas(fallback,fw,fh,demo.points,frame);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
