import {mkdir, copyFile, readFile, writeFile} from 'node:fs/promises';
await mkdir('public', {recursive:true});
await copyFile('index.html','public/index.html');
await copyFile('lib/engine.js','public/engine.js');
const demo = JSON.parse((await readFile('lib/demo.json','utf8')).replace(/^\uFEFF/,''));
await writeFile('public/demo.json',JSON.stringify(demo));
