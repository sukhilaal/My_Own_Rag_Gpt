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
  v[0]=Math.cos(angle)*radius;v[1]=Math.sin(angle)*radius;v[2+group]=1.1;
  for(let j=8;j<16;j++){h=(Math.imul(h,1664525)+1013904223)>>>0;v[j]=(h/4294967296-.5)*.3;}
  return v;
}
export function metrics(a,b){
  let dot=0,aa=0,bb=0,d=0;
  for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];d+=(a[i]-b[i])**2;}
  return {cosine:dot/(Math.sqrt(aa*bb)||1),distance:Math.sqrt(d)};
}
export function createVectorDemo(){
  const points=groups.flatMap((words,group)=>words.map(word=>({word,group,v:vector(word,group)})));
  const cache=new Map();
  function result(index){
    if(cache.has(index))return cache.get(index);
    const [text,group]=prompts[index],v=vector(text,group);
    let best=null;
    for(const point of points){
      if(point.word.toLowerCase()===text.toLowerCase())continue;
      const m=metrics(v,point.v);
      if(!best||m.cosine>best.metrics.cosine)best={point,metrics:m};
    }
    const value={text,v,best};cache.set(index,value);return value;
  }
  return {points,frame(elapsed,reduced=false){
    const t=Math.max(0,elapsed),cycle=2400,index=Math.floor(t/cycle)%prompts.length,local=t%cycle;
    const sample=result(reduced?0:index),typed=reduced?sample.text.length:Math.min(sample.text.length,Math.floor(local/55));
    const complete=typed===sample.text.length;
    const fraction=reduced?1:Math.max(0,Math.min(1,(local-sample.text.length*55-180)/850));
    return {...sample,typed:sample.text.slice(0,typed),complete,progress:fraction*fraction*(3-2*fraction)};
  }};
}
export function projectVector(v){
  return {
    x:v[0]*.68+v[8]*1.35-v[10]*.8+v[12]*.55,
    y:v[1]*.68+v[9]*1.35-v[11]*.8+v[13]*.55,
    z:(v[14]-v[15])*1.7+(v[10]+v[11])*.6
  };
}
export function drawVectorCanvas(ctx,width,height,points,frame){
  const project=v=>{const p=projectVector(v);return {x:width/2+p.x*(width/2-24),y:height/2-p.y*(height/2-18)};};
  function dot(p,r,alpha){
    ctx.globalAlpha=alpha;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  }
  function ring(p,label){
    ctx.strokeStyle='#ff812c';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(p.x,p.y,8,0,Math.PI*2);ctx.stroke();
    dot(p,3.5,1);ctx.font='600 11px Consolas,monospace';ctx.fillStyle='#ff9b53';
    ctx.fillText(label,Math.min(width-12,p.x+11),Math.max(12,p.y-10));
  }
  ctx.clearRect(0,0,width,height);
  points.forEach((p,i)=>dot(project(p.v),1.4+(i%3)*.35,.48+(i%5)*.12));
  if(!frame.complete)return;
  const a=project(frame.v),b=project(frame.best.point.v),amount=frame.progress;
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(amount>0&&len>4){
    const ux=dx/len,uy=dy/len,angle=Math.atan2(dy,dx);
    const gap=Math.min(10,len*.18),start={x:a.x+ux*gap,y:a.y+uy*gap},end={x:b.x-ux*gap,y:b.y-uy*gap};
    const x=start.x+(end.x-start.x)*amount,y=start.y+(end.y-start.y)*amount;
    ctx.save();ctx.strokeStyle='#ff812c';ctx.fillStyle='#ff812c';ctx.lineWidth=2;ctx.shadowColor='#ff7020';ctx.shadowBlur=8;
    ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(x,y);ctx.stroke();
    const size=Math.min(9,(len-2*gap)*amount*.7);
    if(size>2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-size*Math.cos(angle-.48),y-size*Math.sin(angle-.48));ctx.lineTo(x-size*Math.cos(angle+.48),y-size*Math.sin(angle+.48));ctx.closePath();ctx.fill();}
    ctx.restore();
  }
  ring(a,'Q');if(amount>.75)ring(b,'M');
}
