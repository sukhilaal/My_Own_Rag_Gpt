import {appendFile,readFile,writeFile} from 'node:fs/promises';
import {createAI} from '../lib/ai.js';
import {createService} from '../lib/service.js';

const data=JSON.parse(await readFile(new URL('../evals/dataset.json',import.meta.url),'utf8'));
const demo=JSON.parse((await readFile(new URL('../lib/demo.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
const dispatch=createService(demo,createAI({}));
let state;
for(const doc of data.documents){
  const result=await dispatch('/doc/insert','POST',doc,state);
  if(result.status&&result.status>=400)throw new Error('Could not insert evaluation document: '+result.data.error);
  state=result.state;
}
const cases=[];
for(const item of data.cases){
  const result=await dispatch('/doc/ask','POST',{question:item.question,k:data.topK},state);
  if(result.status&&result.status>=400)throw new Error('Evaluation request failed: '+result.data.error);
  const answer=String(result.data.answer||'');
  const retrieved=result.data.contexts||[];
  const context=retrieved.map(c=>c.text).join(' ').toLowerCase();
  const lowerAnswer=answer.toLowerCase();
  const relevant=retrieved.some(c=>c.title.startsWith(item.expectedTitle));
  const phrases=item.requiredPhrases.map(phrase=>({phrase,found:lowerAnswer.includes(phrase.toLowerCase())}));
  const tokens=answer.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  const grounded=tokens.length?tokens.filter(token=>context.includes(token)).length/tokens.length:0;
  cases.push({question:item.question,expectedTitle:item.expectedTitle,retrievedTitles:retrieved.map(c=>c.title),answer,retrievalHit:relevant,keywordCoverage:phrases.filter(p=>p.found).length/phrases.length,groundedness:grounded,phrases});
}
const average=key=>cases.reduce((sum,item)=>sum+item[key],0)/cases.length;
const result={
  evaluatedAt:new Date().toISOString(),
  provider:'local:hash-v1',
  dataset:data.name,
  cases:cases.length,
  topK:data.topK,
  scores:{retrievalHitRate:average('retrievalHit'),answerKeywordCoverage:average('keywordCoverage'),lexicalGroundedness:average('groundedness')},
  details:cases
};
const json=JSON.stringify(result,null,2)+'\n';
await writeFile(new URL('../evals/latest.json',import.meta.url),json);
const pct=value=>(value*100).toFixed(1)+'%';
const lines=[
  '## LLM evaluation scoreboard',
  '',
  `**Provider:** ${result.provider} · **Cases:** ${result.cases} · **Top K:** ${result.topK}`,
  '',
  '| Metric | Score |',
  '| --- | ---: |',
  `| Retrieval hit rate @${result.topK} | ${pct(result.scores.retrievalHitRate)} |`,
  `| Answer keyword coverage | ${pct(result.scores.answerKeywordCoverage)} |`,
  `| Lexical groundedness | ${pct(result.scores.lexicalGroundedness)} |`,
  '',
  `Scores come from the committed ${data.cases.length}-question dataset and the app’s default extractive answer provider. Lexical groundedness checks whether answer words occur in retrieved passages. These reproducible baseline metrics are not human ratings or model-agnostic quality scores. Latest run: ${result.evaluatedAt}.`,
  '',
  '<!-- llm-evals:start -->',
  '<!-- llm-evals:end -->'
].join('\n');
const summary=lines.slice(0,lines.indexOf('<!-- llm-evals:start -->')).trimEnd();
const readmeUrl=new URL('../README.md',import.meta.url);
let readme=await readFile(readmeUrl,'utf8');
const block=/<!-- llm-evals:start -->[\s\S]*?<!-- llm-evals:end -->/;
const headingBlock=/## LLM evaluation scoreboard[\s\S]*?(?=\n## |$)/;
const wrapped='<!-- llm-evals:start -->\n'+summary+'\n<!-- llm-evals:end -->';
if(block.test(readme))readme=readme.replace(block,wrapped);
else if(headingBlock.test(readme))readme=readme.replace(headingBlock,wrapped);
else{
  const marker='## Technology stack';
  readme=readme.replace(marker,wrapped+'\n\n'+marker);
}
await writeFile(readmeUrl,readme);
if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,summary+'\n');
console.log(JSON.stringify(result,null,2));
