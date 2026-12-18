import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleFeed } from './feed.mjs';
import { handleAlerts } from './alerts.mjs';
import { handleAssist } from './assist.mjs';
import { createAuthHandler } from './auth.mjs';
import { handleEmotion, warmEmotion } from './emotion.mjs';
import { handleSpeech } from './speech.mjs';
import { handleMapTile } from './map-tiles.mjs';
import { handleWeather } from './weather.mjs';
import { createChatHandler } from './chat-proxy.mjs';

const root=fileURLToPath(new URL('./dist/',import.meta.url));
const handleAuth=createAuthHandler({configFile:fileURLToPath(new URL('./.account-config.json',import.meta.url))});
const handleChat=createChatHandler({getIdentity:async req=>handleAuth.getVerifiedIdentity(req)||await handleAuth.getVerifiedMobileIdentity(req)});
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.gif':'image/gif','.webp':'image/webp','.json':'application/json; charset=utf-8','.pbf':'application/x-protobuf','.webmanifest':'application/manifest+json'};
export const server=http.createServer(async(req,res)=>{
  try{
    const host=req.headers.host || '';
    let publicHost='';
    try{const publicOrigin=new URL(process.env.SAFEREADY_PUBLIC_ORIGIN||'');if(publicOrigin.protocol==='https:'&&publicOrigin.pathname==='/'&&!publicOrigin.search&&!publicOrigin.hash)publicHost=publicOrigin.host;}catch{}
    if(!/^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/i.test(host)&&!(publicHost&&host===publicHost)){
      res.writeHead(403,{'Content-Type':'text/plain; charset=utf-8'}).end('Forbidden');
      return;
    }
    if(await handleAuth(req,res))return;
    if(await handleChat(req,res))return;
    if(await handleEmotion(req,res))return;
    if(await handleSpeech(req,res))return;
    if(await handleMapTile(req,res))return;
    if(await handleWeather(req,res))return;
    if(await handleAssist(req,res))return;
    if(await handleAlerts(req,res))return;
    if(await handleFeed(req,res))return;
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    const rel=path.relative(root,file);
    if(rel.startsWith('..') || path.isAbsolute(rel) || !Object.hasOwn(types,path.extname(file))){res.writeHead(404).end();return;}
    const content=await readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)],'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-cache'});
    res.end(req.method==='HEAD'?undefined:content);
  }catch(error){res.writeHead(error instanceof URIError?400:error.code==='ENOENT'?404:500).end();}
});
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT || 4173);
  const listenHost=process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
  server.listen(port,listenHost,()=>{console.log('SafeReady Taiwan · http://'+listenHost+':'+server.address().port);warmEmotion();});
}
