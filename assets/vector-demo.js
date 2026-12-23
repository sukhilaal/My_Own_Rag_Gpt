const prompts=['binary tree','sushi recipes','linear algebra','basketball','neural networks','mountain forests'];
const targets=[.3,.78,.45,.18,.67,.38];
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function randomGenerator(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
export function metrics(a,b){
  let dot=0,aa=0,bb=0,d=0;
  for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];d+=(a[i]-b[i])**2;}
  return {cosine:dot/(Math.sqrt(aa*bb)||1),distance:Math.sqrt(d)};
}
function deltaAngle(a,b){
  return Math.atan2(Math.sin(b-a),Math.cos(b-a));
}
export function createVectorDemo(){
  const random=randomGenerator(719),points=[];
  for(let i=0;i<120;i++){
    const x=random()*1.78-.89;
    const y=random()*1.66-.83;
    points.push({id:i+1,x,y});
  }
  const cache=new Map();
  function select(cycle,aspect){
    const key=cycle+':'+aspect.toFixed(3);
    if(cache.has(key))return cache.get(key);
    const rng=randomGenerator((cycle+1)*87231+Math.round(aspect*100));
    const target=targets[cycle%targets.length];
    let best=null;
    for(let n=0;n<1600;n++){
      const ids=Array.from({length:4},()=>Math.floor(rng()*points.length));
      if(new Set(ids).size!==4)continue;
      const [a0,a1,b0,b1]=ids.map(i=>points[i]);
      const ax=(a1.x-a0.x)*aspect,ay=a1.y-a0.y,bx=(b1.x-b0.x)*aspect,by=b1.y-b0.y;
      const la=Math.hypot(ax,ay),lb=Math.hypot(bx,by);
      if(la<.65||lb<.65)continue;
      const cos=(ax*bx+ay*by)/(la*lb),angleA=Math.atan2(ay,ax),angleB=Math.atan2(by,bx);
      const delta=deltaAngle(angleA,angleB);
      let penalty=0;
      for(const t of [.25,.5,.75]){
        const x=b0.x+Math.cos(angleA+delta*t)*lb/aspect*t;
        const y=b0.y+Math.sin(angleA+delta*t)*lb*t;
        if(Math.abs(x)>.94||Math.abs(y)>.94)penalty+=.5;
      }
      const originGap=Math.hypot((a0.x-b0.x)*aspect,a0.y-b0.y);
      const score=Math.abs(cos-target)*3+Math.max(0,1.05-la)*.7+Math.max(0,1.05-lb)*.7+
        Math.max(0,.45-originGap)*2+penalty;
      if(!best||score<best.score)best={a0,a1,b0,b1,ax,ay,bx,by,la,lb,angleA,delta,score};
    }
    if(!best)throw new Error('Could not select vector pair');
    if(cache.size>32)cache.clear();
    cache.set(key,best);return best;
  }
  return {points,frame(elapsed,reduced=false,aspect=1){
    const t=Math.max(0,elapsed),cycle=Math.floor(t/3400),local=t%3400;
    const text=prompts[(reduced?0:cycle)%prompts.length],typed=reduced?text:text.slice(0,Math.floor(local/48));
    const complete=typed===text,start=text.length*48+140;
    const aProgress=reduced?1:smooth((local-start)/650);
    const bProgress=reduced?1:smooth((local-start-760)/1100);
    aspect=Math.max(.1,Math.min(20,Number(aspect)||1));
    const pair=select(reduced?0:cycle,aspect);
    const angle=pair.delta*bProgress,theta=pair.angleA+angle;
    const bx=Math.cos(theta)*pair.lb*bProgress,by=Math.sin(theta)*pair.lb*bProgress;
    const endA={x:pair.a0.x+(pair.a1.x-pair.a0.x)*aProgress,y:pair.a0.y+(pair.a1.y-pair.a0.y)*aProgress};
    const endB={x:pair.b0.x+bx/aspect,y:pair.b0.y+by};
    const comparison=bProgress>0?metrics([pair.ax,pair.ay],[bx,by]):null;
    const cosine=comparison?.cosine??null,distance=comparison?.distance??null;
    return {text,typed,complete,pair,aProgress,bProgress,endA,endB,cosine,distance,angle:Math.abs(angle)};
  }};
}
export function drawVectorCanvas(ctx,width,height,points,frame){
  const map=p=>({x:width/2+p.x*width*.44,y:height/2-p.y*height*.44});
  ctx.clearRect(0,0,width,height);
  for(const point of points){
    const p=map(point);ctx.fillStyle='#fff';ctx.globalAlpha=.48+(point.id%5)*.12;
    ctx.beginPath();ctx.arc(p.x,p.y,1.6+(point.id%3)*.35,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
  if(!frame.complete)return;
  function arrow(start,end,progress,color,label){
    if(progress<=0)return;
    const a=map(start),b=map(end),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(len<1)return;
    const ux=dx/len,uy=dy/len,head=Math.min(20,len*.3);
    ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=4;ctx.lineCap='round';
    ctx.shadowColor=color;ctx.shadowBlur=10;ctx.beginPath();ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x-ux*head*.65,b.y-uy*head*.65);ctx.stroke();
    ctx.beginPath();ctx.moveTo(b.x,b.y);
    ctx.lineTo(b.x-ux*head-uy*head*.48,b.y-uy*head+ux*head*.48);
    ctx.lineTo(b.x-ux*head+uy*head*.48,b.y-uy*head-ux*head*.48);ctx.closePath();ctx.fill();ctx.restore();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(a.x,a.y,4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=color;ctx.font='700 15px Consolas,monospace';
    ctx.fillText(label,Math.max(10,Math.min(width-18,b.x+9)),Math.max(16,b.y-10));
  }
  arrow(frame.pair.a0,frame.endA,frame.aProgress,'#ffc18a','A');
  arrow(frame.pair.b0,frame.endB,frame.bProgress,'#ff7624','B');
}
