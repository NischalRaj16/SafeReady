import {server} from '../server.mjs';
import {stopEmotion} from '../emotion.mjs';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';

server.listen(0,'127.0.0.1');await once(server,'listening');
const root=`http://127.0.0.1:${server.address().port}`;
const check=async(path,method='GET')=>{try{const response=await fetch(root+path,{method,signal:AbortSignal.timeout(25000)});const data=path.includes('.pbf')?null:await response.text();return {path,status:response.status,bytes:Number(response.headers.get('content-length'))||data?.length||0,details:path==='/api/updates'&&data?JSON.parse(data).sources.map(x=>({id:x.id,state:x.state,items:x.items.length})):undefined};}catch(error){return {path,error:error.name};}};
try{
  let auth=false;try{const cfg=JSON.parse(await readFile(new URL('../.account-config.json',import.meta.url)));auth=Boolean(cfg.SAFEREADY_AUTH_URL&&cfg.SAFEREADY_AUTH_PUBLISHABLE_KEY);}catch{}
  const results=await Promise.all([check('/?preview=v29'),check('/assets/captain-cat-hello.gif'),check('/api/weather?lat=25.033&lon=121.565'),check('/api/updates'),check('/api/map/tiles/7/107/54.pbf'),check('/api/chat','POST')]);
  console.log(JSON.stringify({configured:{auth,groq:Boolean(process.env.SAFEREADY_GROQ_API_KEY),mem0:Boolean(process.env.SAFEREADY_MEM0_API_KEY)},results},null,2));
}finally{stopEmotion();await new Promise(resolve=>server.close(resolve));}
