import {tileIntersectsTaiwan} from './dist/map-pack.mjs';

const base='https://tiles.openfreemap.org/planet/latest/';
let active=0;
const queue=[];
async function withLimit(work){
  if(active>=4)await new Promise(resolve=>queue.push(resolve));
  active++;
  try{return await work();}finally{active--;queue.shift()?.();}
}

export async function handleMapTile(req,res){
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(!pathname.startsWith('/api/map/tiles/'))return false;
  res.setHeader('Cache-Control','public, max-age=86400');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'){res.writeHead(405,{Allow:'GET'}).end();return true;}
  const match=pathname.match(/^\/api\/map\/tiles\/(\d{1,2})\/(\d{1,5})\/(\d{1,5})\.pbf$/);
  if(!match||!tileIntersectsTaiwan(...match.slice(1).map(Number))){res.writeHead(404).end();return true;}
  try{
    const bytes=await withLimit(async()=>{
      const response=await fetch(base+match[1]+'/'+match[2]+'/'+match[3]+'.pbf',{
        headers:{'User-Agent':'SafeReady-Taiwan/1.1 (educational disaster guide; https://openfreemap.org/)'},
        signal:AbortSignal.timeout(12000)
      });
      if(!response.ok)throw Error('Tile unavailable');
      return Buffer.from(await response.arrayBuffer());
    });
    if(bytes.length>3_000_000){res.writeHead(502).end();return true;}
    res.writeHead(200,{'Content-Type':'application/x-protobuf'}).end(bytes);
  }catch{res.writeHead(503).end();}
  return true;
}
