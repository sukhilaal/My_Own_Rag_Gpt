import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import handler from '../api/index.js';
const html=await readFile(new URL('../index.html',import.meta.url));
createServer(async(req,res)=>{
  if(req.url==='/'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;}
  if(req.url.startsWith('/api')){
    try{
      const chunks=[];for await(const chunk of req)chunks.push(chunk);
      if(chunks.length)req.body=JSON.parse(Buffer.concat(chunks).toString());
      res.status=code=>{res.statusCode=code;return res;};
      res.json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));};
      await handler(req,res);
    }catch(_){res.writeHead(400);res.end();}
    return;
  }
  res.writeHead(404);res.end();
}).listen(Number(process.env.PORT)||3000,()=>console.log('VectorDB listening on http://localhost:'+(process.env.PORT||3000)));
