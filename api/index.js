import {readFile} from 'node:fs/promises';
import {createService} from '../lib/service.js';
import {createAI} from '../lib/ai.js';
const demo=JSON.parse((await readFile(new URL('../lib/demo.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
const dispatch=createService(demo,createAI());
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  try{
    let body=req.body;
    if(typeof body==='string')body=JSON.parse(body);
    const url=new URL(req.url,'http://local');
    if(req.method==='POST'&&body&&typeof body.path==='string'){
      const out=await dispatch(body.path,body.method||'GET',body.body||{},body.state||null);
      return res.status(out.status||200).json(out);
    }
    const route=url.searchParams.get('route');
    if(!route)return res.status(400).json({error:'Provide an API path.'});
    url.searchParams.delete('route');
    const state=body?.state||null;
    const input=body?.body||body||{};
    const out=await dispatch(route+(url.search?'?'+url.searchParams.toString():''),req.method,input,state);
    return res.status(out.status||200).json(out.state?{...out.data,state:out.state}:out.data);
  }catch(e){return res.status(500).json({error:e.message||'Request failed.'});}
}
