import {WebGLRenderer,Scene,PerspectiveCamera,Group,BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,LineSegments,LineBasicMaterial,Color,CanvasTexture} from '/vendor/three.module.js';

const stage=document.querySelector('.hero-stage');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

let renderer,scene,camera,field,visible=true,targetX=0,targetY=0;
try{
  renderer=new WebGLRenderer({canvas:document.getElementById('hero-canvas'),alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  scene=new Scene();
  camera=new PerspectiveCamera(38,1,.1,100);
  camera.position.z=6.6;
  field=new Group();scene.add(field);
  const positions=[],colors=[],segments=[];
  const warm=new Color('#ff7621'),bright=new Color('#ffe2af');
  const count=1800;
  function knot(t){
    const r=1.12+.38*Math.cos(3*t);
    return [r*Math.cos(2*t),r*Math.sin(2*t),.55*Math.sin(3*t)];
  }
  let seed=29;
  function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<count;i++){
    const t=i/count*Math.PI*2,p=knot(t);
    const spread=(random()-.5)*.38;
    positions.push(p[0]+spread,p[1]+(random()-.5)*.28,p[2]+(random()-.5)*.2);
    const c=warm.clone().lerp(bright,random()*.85);
    colors.push(c.r,c.g,c.b);
    if(i%3===0){const q=knot((i+3)/count*Math.PI*2);segments.push(...p,...q);}
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new Float32BufferAttribute(colors,3));
  const dot=document.createElement('canvas');dot.width=32;dot.height=32;
  const dc=dot.getContext('2d'),gradient=dc.createRadialGradient(16,16,1,16,16,16);
  gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.35,'rgba(255,255,255,.9)');gradient.addColorStop(1,'rgba(255,255,255,0)');
  dc.fillStyle=gradient;dc.fillRect(0,0,32,32);
  const texture=new CanvasTexture(dot);
  field.add(new Points(geo,new PointsMaterial({size:.065,map:texture,vertexColors:true,transparent:true,depthWrite:false,opacity:.95})));
  const lineGeo=new BufferGeometry();lineGeo.setAttribute('position',new Float32BufferAttribute(segments,3));
  field.add(new LineSegments(lineGeo,new LineBasicMaterial({color:0xff8b38,transparent:true,opacity:.25})));
  const orbit=[];
  for(let i=0;i<240;i++){
    const a=i/240*Math.PI*2,b=(i+1)/240*Math.PI*2;
    orbit.push(2.12*Math.cos(a),2.12*Math.sin(a),0,2.12*Math.cos(b),2.12*Math.sin(b),0);
  }
  const ringGeo=new BufferGeometry();ringGeo.setAttribute('position',new Float32BufferAttribute(orbit,3));
  const ring=new LineSegments(ringGeo,new LineBasicMaterial({color:0xff8030,transparent:true,opacity:.22}));
  ring.rotation.x=.4;ring.rotation.y=-.35;scene.add(ring);
  function resize(){
    const rect=stage.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    renderer.setSize(rect.width,rect.height,false);
    camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();
    camera.position.z=camera.aspect<1?7.8:6.6;
    renderer.render(scene,camera);
  }
  new ResizeObserver(resize).observe(stage);resize();
  field.rotation.set(.3,-.3,-.22);
  stage.classList.add('is-ready');
  stage.addEventListener('pointermove',e=>{
    const r=stage.getBoundingClientRect();
    targetX=(e.clientY-r.top-r.height/2)/r.height*.55;
    targetY=(e.clientX-r.left-r.width/2)/r.width*.7;
  });
  stage.addEventListener('pointerleave',()=>{targetX=0;targetY=0;});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}).observe(stage);
}catch(_){stage.classList.remove('is-ready');}

function tick(time){
  if(lenis)lenis.raf(time);
  if(renderer&&field&&visible){
    if(!reduced){
      field.rotation.x+=(.3+targetX-field.rotation.x)*.045;
      field.rotation.y+=(-.3+targetY+Math.sin(time*.00025)*.25-field.rotation.y)*.045;
      field.rotation.z=-.22+Math.sin(time*.00018)*.08;
    }
    renderer.render(scene,camera);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
