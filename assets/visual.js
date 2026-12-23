import {WebGLRenderer,Scene,OrthographicCamera,Group,BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,CanvasTexture,Mesh,MeshBasicMaterial,ConeGeometry,CylinderGeometry,SphereGeometry,Vector3,Sprite,SpriteMaterial} from '/vendor/three.module.js';
import {createVectorDemo,drawVectorCanvas} from './vector-demo.js';
import {heroPhase,pipelineStages} from './pipeline.js';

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
let renderer,scene,camera,field,arrowA,arrowB,originDot,fallback,fw=1,fh=1,aspect=1;
let visible=true,heroStarted=null,lastText='',lastTitleCount=-1,tilt=0;
const pipeline=document.getElementById('hero-pipeline'),stageLabel=document.getElementById('hero-stage-label');
const nodes=[...pipeline.querySelectorAll('.pipeline-node')],packet=document.getElementById('pipeline-packet');
const nodeX=[42,133,240,344,434];
let currentKind='',currentStage=-1;
function showPhase(phase){
  if(currentKind!==phase.kind){
    currentKind=phase.kind;
    stage.classList.toggle('show-pipeline',phase.kind==='pipeline');
    pipeline.hidden=phase.kind!=='pipeline';
    stageLabel.textContent=phase.kind==='pipeline'?'Document / Transformer pipeline':'A + B / Cosine similarity';
    if(phase.kind==='vector'){lastText='\0';currentStage=-1;}
  }
  if(phase.kind!=='pipeline')return;
  if(currentStage!==phase.stage){
    currentStage=phase.stage;
    nodes.forEach((node,i)=>{
      node.classList.toggle('is-active',i===phase.stage);
      node.classList.toggle('is-passed',i<phase.stage);
    });
    query.textContent=pipelineStages[phase.stage].name;
    match.textContent=pipelineStages[phase.stage].detail;
    similarity.textContent='Stage '+(phase.stage+1)+' / 5';
  }
  const from=Math.min(4,Math.floor(phase.packet)),to=Math.min(4,from+1);
  const fraction=phase.packet-from;
  packet.setAttribute('cx',String(nodeX[from]+(nodeX[to]-nodeX[from])*fraction));
  packet.style.opacity=from===4?'0':'1';
}
const up=new Vector3(0,1,0);
function makeArrow(color,label){
  const group=new Group(),shaft=new Mesh(new CylinderGeometry(.014,.014,1,16),new MeshBasicMaterial({color}));
  const head=new Mesh(new ConeGeometry(.052,.12,20),new MeshBasicMaterial({color}));
  const tag=document.createElement('canvas');tag.width=64;tag.height=64;
  const ctx=tag.getContext('2d');ctx.fillStyle='#'+color.toString(16).padStart(6,'0');
  ctx.font='bold 40px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,32,32);
  const sprite=new Sprite(new SpriteMaterial({map:new CanvasTexture(tag),transparent:true,depthTest:false}));
  sprite.scale.set(.17,.17,1);group.add(shaft,head);field.add(group,sprite);
  return {group,shaft,head,sprite};
}
function world(p){return new Vector3(p.x*aspect*.88,p.y*.88,0);}
function setArrow(arrow,start,end,progress){
  arrow.group.visible=arrow.sprite.visible=progress>0;
  if(progress<=0)return;
  const a=world(start),b=world(end),dir=b.clone().sub(a),len=dir.length();
  if(len<.001){arrow.group.visible=arrow.sprite.visible=false;return;}
  dir.normalize();
  const head=Math.min(.12,len*.3),shaft=Math.max(.001,len-head*.7);
  arrow.group.position.copy(a);arrow.group.quaternion.setFromUnitVectors(up,dir);
  arrow.shaft.scale.y=shaft;arrow.shaft.position.y=shaft/2;
  arrow.head.scale.setScalar(Math.min(1,len/.15));arrow.head.position.y=len-head/2;
  arrow.sprite.position.copy(b).add(new Vector3(.07,.07,.01));
}
function resize(){
  if(renderer&&camera){
    const r=canvas.getBoundingClientRect();
    if(r.width&&r.height){
      aspect=r.width/r.height;renderer.setSize(r.width,r.height,false);
      camera.left=-aspect;camera.right=aspect;camera.top=1;camera.bottom=-1;camera.updateProjectionMatrix();
    }
  }
  if(fallback){
    const r=fallbackCanvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    fw=Math.max(1,r.width);fh=Math.max(1,r.height);aspect=fw/fh;
    fallbackCanvas.width=fw*dpr;fallbackCanvas.height=fh*dpr;fallback.setTransform(dpr,0,0,dpr,0,0);
  }
}
try{
  renderer=new WebGLRenderer({canvas,alpha:true,antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  scene=new Scene();camera=new OrthographicCamera(-1,1,1,-1,.1,100);camera.position.z=5;
  field=new Group();scene.add(field);
  const coords=[];
  demo.points.forEach(p=>coords.push(p.x,p.y,0));
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(coords,3));
  const dot=document.createElement('canvas');dot.width=32;dot.height=32;
  const ctx=dot.getContext('2d'),gradient=ctx.createRadialGradient(16,16,2,16,16,16);
  gradient.addColorStop(0,'#fff');gradient.addColorStop(.4,'rgba(255,255,255,.95)');gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
  const cloud=new Points(geo,new PointsMaterial({color:0xffffff,size:3.8,sizeAttenuation:false,map:new CanvasTexture(dot),transparent:true,depthWrite:false,opacity:.8}));
  field.add(cloud);
  // The cloud shares the same aspect correction as the arrows.
  cloud.scale.set(aspect*.88,.88,1);
  arrowA=makeArrow(0xffc18a,'A');arrowB=makeArrow(0xff7624,'B');
  originDot=new Mesh(new SphereGeometry(.025,16,12),new MeshBasicMaterial({color:0xffffff}));
  field.add(originDot);originDot.visible=false;
  stage.classList.add('is-ready');
}catch(_){
  renderer=null;stage.classList.add('use-canvas');fallback=fallbackCanvas.getContext('2d');
}
resize();
if(renderer&&field){
  field.children[0].scale.set(aspect*.88,.88,1);
}
new ResizeObserver(()=>{
  resize();if(renderer&&field)field.children[0].scale.set(aspect*.88,.88,1);
}).observe(stage);
stage.addEventListener('pointermove',e=>{
  const r=stage.getBoundingClientRect();tilt=(e.clientX-r.left-r.width/2)/r.width*.035;
});
stage.addEventListener('pointerleave',()=>{tilt=0;});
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
    const elapsed=Math.max(0,time-heroStarted),phase=heroPhase(elapsed,reduced);
    showPhase(phase);
    if(!reduced){
      const one='Explore your',two='vector space.',count=Math.floor(elapsed/42);
      if(count!==lastTitleCount&&count<=one.length+two.length+15){
        document.getElementById('hero-line-one').textContent=one.slice(0,count);
        document.getElementById('hero-line-two').textContent=two.slice(0,Math.max(0,count-one.length-3));
        if(count>one.length+two.length+14)document.getElementById('hero-title').classList.remove('is-typing');
        lastTitleCount=count;
      }
    }
    if(phase.kind==='vector'){
    const frame=demo.frame(phase.elapsed,false,aspect);
    if(frame.typed!==lastText){
      query.textContent=frame.typed;
      match.textContent=frame.complete?'A P'+frame.pair.a0.id+'→P'+frame.pair.a1.id+' · B P'+frame.pair.b0.id+'→P'+frame.pair.b1.id:'Typing query';
      lastText=frame.typed;
    }
    similarity.textContent=frame.cosine!==null?'cos '+frame.cosine.toFixed(3)+' · '+(frame.angle*180/Math.PI).toFixed(0)+'°':'—';
    if(visible&&renderer){
      field.rotation.z+=(tilt-field.rotation.z)*.05;
      originDot.visible=frame.complete&&frame.aProgress>0;
      if(frame.complete){
        originDot.position.copy(world(frame.pair.a0));
        setArrow(arrowA,frame.pair.a0,frame.endA,frame.aProgress);
        setArrow(arrowB,frame.pair.b0,frame.endB,frame.bProgress);
      }else{arrowA.group.visible=arrowA.sprite.visible=arrowB.group.visible=arrowB.sprite.visible=false;}
      renderer.render(scene,camera);
    }else if(visible&&fallback)drawVectorCanvas(fallback,fw,fh,demo.points,frame);
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
