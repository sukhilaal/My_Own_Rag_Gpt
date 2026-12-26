import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import handler from '../api/index.js';
const html=await readFile(new URL('../index.html',import.meta.url));
const files={
  '/assets/app.css':['../assets/app.css','text/css'],
  '/assets/vector-demo.js':['../assets/vector-demo.js','text/javascript'],
  '/assets/loader.js':['../assets/loader.js','text/javascript'],
  '/assets/visual.js':['../assets/visual.js','text/javascript'],
  '/vendor/three.module.js':['../node_modules/three/build/three.module.js','text/javascript'],
  '/vendor/lenis.mjs':['../node_modules/lenis/dist/lenis.mjs','text/javascript']
};
createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;}
  if(files[path]&&req.method==='GET'){
    const [file,type]=files[path];
    try{res.writeHead(200,{'Content-Type':type});res.end(await readFile(new URL(file,import.meta.url)));}
    catch(_){res.end();}
    return;
  }
  if(path.startsWith('/api')){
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
}).listen(Number(process.env.PORT)||3000,()=>console.log('My Own mini LLM listening on http://localhost:'+(process.env.PORT||3000)));
