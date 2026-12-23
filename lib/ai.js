function localEmbedding(text){
  const v=Array(768).fill(0);
  const words=text.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  for(const word of words){let h=2166136261;for(const c of word){h^=c.codePointAt(0);h=Math.imul(h,16777619);}v[(h>>>0)%768]+=1;}
  const norm=Math.hypot(...v)||1;return v.map(x=>x/norm);
}
export function createAI(env=process.env){
  const base=(env.OLLAMA_URL||'').replace(/\/$/,'');
  const embedModel=env.OLLAMA_EMBED_MODEL||'nomic-embed-text', genModel=env.OLLAMA_GEN_MODEL||'llama3.2';
  async function call(path,payload){
    const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(55000)});
    if(!r.ok)throw new Error('Hosted Ollama request failed. Check model availability.');return r.json();
  }
  return {
    async info(){return base?{provider:'ollama',embedModel,genModel,modelId:'ollama:'+embedModel}:{provider:'local',embedModel:'Token hashing (768D)',genModel:'Extractive answer',modelId:'local:hash-v1'};},
    async embed(text){if(!base)return localEmbedding(text);const r=await call('/api/embed',{model:embedModel,input:text});if(!r.embeddings?.[0]?.length)throw new Error('Embedding model returned no vector.');return r.embeddings[0];},
    async generate(question,contexts){
      if(base){const context=contexts.map(c=>c.title+'\n'+c.text).join('\n\n');const r=await call('/api/generate',{model:genModel,stream:false,prompt:'Answer the question using the supplied documents when relevant.\nDocuments:\n'+context+'\nQuestion: '+question+'\nAnswer:'});return r.response||'';}
      if(!contexts.length)return 'Add a document to retrieve an answer.';
      const terms=new Set(question.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]);
      const sentences=contexts.flatMap(c=>c.text.match(/[^.!?]+[.!?]*/g)||[c.text]).map(s=>s.trim()).filter(Boolean);
      const ranked=sentences.map((s,i)=>({s,i,score:(s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>terms.has(w)).length})).sort((a,b)=>b.score-a.score||a.i-b.i);
      return ranked[0]?.score?ranked.slice(0,2).map(x=>x.s).join(' '):'No matching answer found in the documents.';
    }
  };
}
