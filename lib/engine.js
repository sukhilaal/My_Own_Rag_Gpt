export function distance(a,b,metric='cosine') {
  let dot=0,aa=0,bb=0,sum=0;
  for(let i=0;i<a.length;i++){
    const d=a[i]-b[i]; sum+=metric==='manhattan'?Math.abs(d):d*d;
    dot+=a[i]*b[i]; aa+=a[i]*a[i]; bb+=b[i]*b[i];
  }
  if(metric==='cosine') return aa*bb<1e-18?1:1-dot/Math.sqrt(aa*bb);
  return metric==='manhattan'?sum:Math.sqrt(sum);
}
export class KDTree {
  constructor(items,dims){this.dims=dims;this.root=null;for(const item of items)this.insert(item);}
  insert(item){let p=this.root, depth=0;if(!p){this.root={item};return;}
    while(true){const side=item.embedding[depth%this.dims]<p.item.embedding[depth%this.dims]?'left':'right';
      if(!p[side]){p[side]={item};return;}p=p[side];depth++;}}
  search(q,k,metric){const best=[];const visit=(n,d)=>{if(!n)return;
    const dist=distance(q,n.item.embedding,metric); best.push([dist,n.item.id]);best.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(best.length>k)best.pop();
    const diff=q[d%this.dims]-n.item.embedding[d%this.dims];
    visit(diff<0?n.left:n.right,d+1);
    if(metric==='cosine'||best.length<k||Math.abs(diff)<=best.at(-1)[0])visit(diff<0?n.right:n.left,d+1);
  };visit(this.root,0);return best;}
}
export class HNSW {
  constructor(items,metric='cosine',M=16){this.nodes=new Map();this.entry=null;this.top=-1;this.M=M;this.seed=42;this.metric=metric;for(const item of items)this.insert(item);}
  random(){this.seed=(1664525*this.seed+1013904223)>>>0;return (this.seed+1)/4294967297;}
  layer(q,entry,ef,l,metric){const node=this.nodes.get(entry);if(!node)return [];
    const first=[distance(q,node.item.embedding,metric),entry], candidates=[first], found=[first], visited=new Set([entry]);
    const sort=(a,b)=>a[0]-b[0]||a[1]-b[1];
    while(candidates.length){candidates.sort(sort);const [d,id]=candidates.shift();found.sort(sort);
      if(found.length>=ef&&d>found.at(-1)[0])break;
      for(const next of this.nodes.get(id).links[l]||[]){if(visited.has(next)||!this.nodes.has(next))continue;visited.add(next);
        const nd=distance(q,this.nodes.get(next).item.embedding,metric);
        if(found.length<ef||nd<found.at(-1)[0]){candidates.push([nd,next]);found.push([nd,next]);found.sort(sort);if(found.length>ef)found.pop();}
      }
    }return found.sort(sort);
  }
  insert(item){const level=Math.min(12,Math.floor(-Math.log(this.random())/Math.log(this.M)));
    const n={item,level,links:Array.from({length:level+1},()=>[])};this.nodes.set(item.id,n);
    if(this.entry===null){this.entry=item.id;this.top=level;return;}
    let ep=this.entry;
    for(let l=this.top;l>level;l--)ep=this.layer(item.embedding,ep,1,l,this.metric)[0]?.[1]??ep;
    for(let l=Math.min(this.top,level);l>=0;l--){
      const w=this.layer(item.embedding,ep,200,l,this.metric), cap=l===0?2*this.M:this.M;
      n.links[l]=w.slice(0,cap).map(x=>x[1]);
      for(const id of n.links[l]){const other=this.nodes.get(id), links=other.links[l];links.push(item.id);
        if(links.length>cap){links.sort((a,b)=>distance(other.item.embedding,this.nodes.get(a).item.embedding,this.metric)-distance(other.item.embedding,this.nodes.get(b).item.embedding,this.metric));links.length=cap;}}
      ep=w[0]?.[1]??ep;
    }
    if(level>this.top){this.top=level;this.entry=item.id;}
  }
  search(q,k,metric=this.metric){if(this.entry===null)return [];let ep=this.entry;
    for(let l=this.top;l>0;l--)ep=this.layer(q,ep,1,l,metric)[0]?.[1]??ep;
    return this.layer(q,ep,Math.max(50,k),0,metric).slice(0,k);
  }
  info(){const nodesPerLayer=Array(Math.max(1,this.top+1)).fill(0),edgesPerLayer=[...nodesPerLayer],nodes=[],edges=[];
    for(const [id,n] of this.nodes){nodes.push({id,metadata:n.item.metadata,category:n.item.category,maxLyr:n.level});
      for(let l=0;l<=n.level;l++){nodesPerLayer[l]++;for(const dst of n.links[l])if(id<dst){edgesPerLayer[l]++;edges.push({src:id,dst,lyr:l});}}}
    return {topLayer:this.top,nodeCount:nodes.length,nodesPerLayer,edgesPerLayer,nodes,edges};
  }
}
export class VectorDB {
  constructor(items){this.items=items;this.kd=new KDTree(items,16);this.graph=new HNSW(items);}
  search(q,k,metric,algo){const start=performance.now();let raw;
    if(algo==='kdtree')raw=this.kd.search(q,k,metric);
    else if(algo==='bruteforce')raw=this.items.map(v=>[distance(q,v.embedding,metric),v.id]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,k);
    else raw=this.graph.search(q,k,metric);
    const latencyUs=(performance.now()-start)*1000;
    return {results:raw.map(([distance,id])=>({...this.items.find(v=>v.id===id),distance})),latencyUs,algo,metric};
  }
}
export function chunkText(text,size=250,overlap=30){const words=text.trim().split(/\s+/).filter(Boolean),chunks=[];
  for(let i=0;i<words.length;i+=size-overlap){chunks.push(words.slice(i,i+size).join(' '));if(i+size>=words.length)break;}return chunks;}
