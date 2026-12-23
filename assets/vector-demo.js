const groups=[
  ['Binary search','Tree traversal','Graph traversal','Hash table','Recursion','Dynamic programming','Linked list','Heap queue','Depth first search','Breadth first search','Sorting algorithms','Vector index'],
  ['Calculus','Linear algebra','Matrix multiplication','Probability','Statistics','Derivatives','Integrals','Geometry','Number theory','Combinatorics','Differential equations','Eigenvalues'],
  ['Sushi rolls','Rice bowl','Miso soup','Pizza dough','Pasta sauce','Ramen noodles','Bread baking','Taco recipe','Food ingredients','Cooking methods','Fresh herbs','Japanese cuisine'],
  ['Basketball court','Football match','Tennis serve','Chess strategy','Swimming race','Sports training','Team tactics','Olympic games','Running track','Ball control','Game strategy','Athletic skills'],
  ['Neural network','Deep learning','Language model','Text embeddings','Semantic search','Machine learning','Vector similarity','Document retrieval','Attention layers','Generative AI','Training data','Retrieval augmented generation'],
  ['Mountain trail','Forest canopy','Ocean waves','River valley','Flower petals','Bird migration','Desert landscape','Nature photography','Climate patterns','Green woodland','Coastal scenery','Wildlife habitat']
];
const prompts=[['binary tree',0],['sushi recipes',2],['linear algebra',1],['basketball',3],['neural networks',4],['mountain forests',5]];
function hash(text){
  let h=2166136261;
  for(const c of text.toLowerCase()){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
  return h>>>0;
}
export function vector(text,group){
  let h=hash(text);
  const angle=group*Math.PI/3+((h%1000)/1000-.5)*.48;
  const radius=.70+(((h>>>10)%1000)/1000-.5)*.22;
  const v=Array(16).fill(0);
  v[0]=Math.cos(angle)*radius;v[1]=Math.sin(angle)*radius;v[2+group]=.9;
  for(let j=8;j<16;j++){h=(Math.imul(h,1664525)+1013904223)>>>0;v[j]=(h/4294967296-.5)*1.05;}
  return v;
}
export function metrics(a,b){
  let dot=0,aa=0,bb=0,d=0;
  for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];d+=(a[i]-b[i])**2;}
  return {cosine:dot/(Math.sqrt(aa*bb)||1),distance:Math.sqrt(d)};
}
function unit(v){const n=Math.hypot(...v)||1;return v.map(x=>x/n);}
export function comparison(a,b,progress){
  const u=unit(a),v=unit(b),cos=Math.max(-1,Math.min(1,metrics(u,v).cosine));
  const targetAngle=Math.acos(cos);
  let orth=v.map((x,i)=>x-cos*u[i]),norm=Math.hypot(...orth);
  if(norm<1e-8){
    const axis=u.reduce((best,x,i)=>Math.abs(x)<Math.abs(u[best])?i:best,0);
    orth=u.map((x,i)=>(i===axis?1:0)-u[axis]*x);norm=Math.hypot(...orth);
  }
  orth=orth.map(x=>x/norm);
  const angle=targetAngle*Math.max(0,Math.min(1,progress));
  const moving=u.map((x,i)=>x*Math.cos(angle)+orth[i]*Math.sin(angle));
  return {angle,targetAngle,cosine:metrics(u,moving).cosine,distance:metrics(u,moving).distance};
}
export function createVectorDemo(){
  const points=groups.flatMap((words,group)=>words.map(word=>({word,group,v:vector(word,group)})));
  const cache=new Map();
  function result(index){
    if(cache.has(index))return cache.get(index);
    const [text,group]=prompts[index],v=vector(text,group);
    let best=null;
    for(const point of points){
      if(point.group!==group||point.word.toLowerCase()===text.toLowerCase())continue;
      const m=metrics(v,point.v),target=[.3,.78,.45,.18,.67,.38][index],score=Math.abs(m.cosine-target);
      if(!best||score<best.score)best={point,metrics:m,score};
    }
    const value={text,v,best};cache.set(index,value);return value;
  }
  return {points,frame(elapsed,reduced=false){
    const t=Math.max(0,elapsed),cycle=3000,index=Math.floor(t/cycle)%prompts.length,local=t%cycle;
    const sample=result(reduced?0:index),typed=reduced?sample.text.length:Math.min(sample.text.length,Math.floor(local/55));
    const complete=typed===sample.text.length;
    const fraction=reduced?1:Math.max(0,Math.min(1,(local-sample.text.length*55-150)/1200));
    const progress=fraction*fraction*(3-2*fraction);
    return {...sample,typed:sample.text.slice(0,typed),complete,progress,
      comparison:comparison(sample.v,sample.best.point.v,progress)};
  }};
}
export function drawVectorCanvas(ctx,width,height,points,frame){
  ctx.clearRect(0,0,width,height);
  for(let i=0;i<85;i++){
    const x=((i*73+19)%997)/997*width,y=((i*137+43)%991)/991*height;
    ctx.globalAlpha=.17+(i%4)*.07;ctx.fillStyle='#fff';
    ctx.beginPath();ctx.arc(x,y,1+(i%3)*.3,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
  if(!frame.complete)return;
  const origin={x:width*.42,y:height*.83},length=Math.min(width*.43,height*.76);
  const grow=Math.min(1,frame.progress*4),angle=frame.comparison.angle;
  const arrow=(theta,color,label)=>{
    if(grow<=0)return;
    const len=length*grow,dx=Math.cos(theta),dy=-Math.sin(theta);
    const x=origin.x+dx*len,y=origin.y+dy*len,head=Math.min(19,len*.27);
    ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=4;ctx.lineCap='round';
    ctx.shadowColor=color;ctx.shadowBlur=12;
    ctx.beginPath();ctx.moveTo(origin.x,origin.y);ctx.lineTo(x-dx*head*.65,y-dy*head*.65);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-dx*head-dy*head*.48,y-dy*head+dx*head*.48);
    ctx.lineTo(x-dx*head+dy*head*.48,y-dy*head-dx*head*.48);ctx.closePath();ctx.fill();ctx.restore();
    ctx.fillStyle=color;ctx.font='700 14px Consolas,monospace';
    ctx.fillText(label,Math.max(8,Math.min(width-18,x+9)),Math.max(15,y-8));
  };
  if(grow>0){
    const radius=Math.min(44,length*.28)*grow;
    ctx.fillStyle='#ff812c25';ctx.strokeStyle='#ff9b53';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(origin.x,origin.y);ctx.arc(origin.x,origin.y,radius,0,-angle,true);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(origin.x,origin.y,radius,0,-angle,true);ctx.stroke();
    arrow(0,'#ffc18a','A');arrow(angle,'#ff7624','B');
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(origin.x,origin.y,4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffb477';ctx.font='600 12px Consolas,monospace';
    ctx.fillText('θ '+(angle*180/Math.PI).toFixed(1)+'°',Math.min(width-70,origin.x+radius+9),Math.max(15,origin.y-radius*.55));
  }
}
