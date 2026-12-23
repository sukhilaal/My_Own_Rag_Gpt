import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
const html=await readFile('index.html','utf8');
const start=html.indexOf('<script>')+8, end=html.indexOf('</script>',start);
new Script(html.slice(start,end));
console.log('UI script parses');
