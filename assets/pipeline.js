export const VECTOR_DURATION=3400;
export const PIPELINE_DURATION=7500;
export const pipelineStages=[
  {name:'PDF upload',detail:'Reading document'},
  {name:'Chunking',detail:'Splitting text into chunks'},
  {name:'Transformer',detail:'Encoding tokens through layers'},
  {name:'Embeddings',detail:'Producing vector representations'},
  {name:'Vector index',detail:'Storing vectors for retrieval'}
];
export function heroPhase(elapsed,reduced=false){
  if(reduced)return {kind:'pipeline',stage:4,progress:1,packet:4};
  const t=Math.max(0,elapsed)%(VECTOR_DURATION+PIPELINE_DURATION);
  if(t<VECTOR_DURATION)return {kind:'vector',elapsed:t};
  const progress=Math.min(1,(t-VECTOR_DURATION)/PIPELINE_DURATION);
  const step=progress*5;
  return {kind:'pipeline',stage:Math.min(4,Math.floor(step)),progress,packet:Math.min(4,step)};
}
