import {VectorDB,HNSW,distance,chunkText} from './engine.js';
export function createService(demo,ai){
  return async function dispatch(path,method,body={},state=null){
    const s=state||{items:structuredClone(demo),docs:[],nextId:21,nextDocId:1};
    const url=new URL(path,'http://local'), p=url.pathname, params=url.searchParams;
    const fail=(error,status=400)=>({data:{error},status});
    const result=(data,changed=false)=>({data,...(changed?{state:s}:{})});
    const kValue=v=>Math.max(1,Math.min(100,Math.floor(Number(v)||5)));
    if(p==='/status'&&method==='GET'){const info=await ai.info();return result({...info,ollamaAvailable:info.provider==='ollama',aiAvailable:true,docCount:s.docs.length,docDims:s.docs[0]?.embedding.length||0,demoDims:16,demoCount:s.items.length});}
    if(p==='/stats'&&method==='GET')return result({count:s.items.length,dims:16,algorithms:['bruteforce','kdtree','hnsw'],metrics:['euclidean','cosine','manhattan']});
    if(p==='/items'&&method==='GET')return result(s.items);
    if(p==='/insert'&&method==='POST'){
      if(typeof body.metadata!=='string'||!body.metadata.trim()||!Array.isArray(body.embedding)||body.embedding.length!==16||!body.embedding.every(Number.isFinite))return fail('Provide metadata and a 16D vector.');
      if(s.items.length>=500)return fail('Vector limit reached.');
      const id=s.nextId++;s.items.push({id,metadata:body.metadata.slice(0,300),category:String(body.category||'custom').slice(0,40),embedding:body.embedding});return result({id},true);
    }
    const del=p.match(/^\/delete\/(\d+)$/);
    if(del&&method==='DELETE'){const i=s.items.findIndex(x=>x.id===Number(del[1]));if(i<0)return result({ok:false});s.items.splice(i,1);return result({ok:true},true);}
    if(p==='/hnsw-info'&&method==='GET')return result(new HNSW(s.items).info());
    if((p==='/search'||p==='/benchmark')&&method==='GET'){
      const q=(params.get('v')||'').split(',').map(Number),metric=params.get('metric')||'cosine',algo=params.get('algo')||'hnsw',k=kValue(params.get('k'));
      if(q.length!==16||!q.every(Number.isFinite)||!['cosine','euclidean','manhattan'].includes(metric)||!['hnsw','kdtree','bruteforce'].includes(algo))return fail('Invalid vector, metric or algorithm.');
      const db=new VectorDB(s.items);
      if(p==='/search')return result(db.search(q,k,metric,algo));
      return result({bruteforceUs:db.search(q,k,metric,'bruteforce').latencyUs,kdtreeUs:db.search(q,k,metric,'kdtree').latencyUs,hnswUs:db.search(q,k,metric,'hnsw').latencyUs,itemCount:s.items.length});
    }
    if(p==='/doc/list'&&method==='GET')return result(s.docs.map(d=>({id:d.id,title:d.title,preview:d.text.slice(0,120)+(d.text.length>120?'…':''),words:d.text.trim().split(/\s+/).length})));
    const dd=p.match(/^\/doc\/delete\/(\d+)$/);
    if(dd&&method==='DELETE'){const i=s.docs.findIndex(d=>d.id===Number(dd[1]));if(i<0)return result({ok:false});s.docs.splice(i,1);return result({ok:true},true);}
    if(p==='/doc/insert'&&method==='POST'){
      if(typeof body.title!=='string'||typeof body.text!=='string'||!body.title.trim()||!body.text.trim()||body.text.length>30000)return fail('Provide a title and up to 30,000 characters of text.');
      const chunks=chunkText(body.text);if(s.docs.length+chunks.length>100)return fail('Document chunk limit reached.');
      const info=await ai.info();if(s.docs.some(d=>d.provider!==info.modelId))return fail('Model changed. Remove old documents and insert them again.');
      const embeddings=[];for(const text of chunks)embeddings.push(await ai.embed(text));
      const ids=[];for(let i=0;i<chunks.length;i++){const id=s.nextDocId++;ids.push(id);s.docs.push({id,title:body.title.trim().slice(0,300)+(chunks.length>1?' ['+(i+1)+'/'+chunks.length+']':''),text:chunks[i],embedding:embeddings[i],provider:info.modelId});}
      return result({ids,chunks:chunks.length,dims:embeddings[0].length},true);
    }
    if((p==='/doc/search'||p==='/doc/ask')&&method==='POST'){
      if(typeof body.question!=='string'||!body.question.trim()||body.question.length>4000)return fail('Provide a question of up to 4,000 characters.');
      const info=await ai.info();if(s.docs.some(d=>d.provider!==info.modelId))return fail('Model changed. Remove old documents and insert them again.');
      const q=await ai.embed(body.question),graph=new HNSW(s.docs.map(d=>({...d,metadata:d.title})));
      const contexts=graph.search(q,kValue(body.k),'cosine').map(([distance,id])=>{const d=s.docs.find(x=>x.id===id);return {id,title:d.title,text:d.text,distance};});
      if(p==='/doc/search')return result({contexts:contexts.map(({id,title,distance})=>({id,title,distance}))});
      const answer=await ai.generate(body.question,contexts);
      return result({answer,model:info.genModel,contexts,docCount:s.docs.length});
    }
    return fail('Endpoint not found.',404);
  };
}
