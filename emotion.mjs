import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('./',import.meta.url));
const model=path.join(root,'models','emotion_roberta_base_v2','model.safetensors');
const workerScript=path.join(root,'emotion_worker.py');
let worker, buffer='', sequence=0;
const pending=new Map();

function rejectAll(){for(const [id,item] of pending){clearTimeout(item.timer);item.reject(Error('Emotion model unavailable'));pending.delete(id);}}
function startWorker(){
  if(worker)return worker;
  if(!existsSync(model))throw Error('Emotion model unavailable');
  const env={...process.env,PYTHONPATH:path.join(root,'.python-packages')+(process.env.PYTHONPATH?path.delimiter+process.env.PYTHONPATH:''),HF_HOME:path.join(root,'.model-cache'),HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1'};
  worker=spawn(process.env.SAFEREADY_PYTHON || 'python',['-u',workerScript],{cwd:root,env,stdio:['pipe','pipe','ignore'],windowsHide:true});
  worker.stdout.setEncoding('utf8');
  worker.stdout.on('data',chunk=>{
    buffer+=chunk;
    if(buffer.length>16384){worker.kill();return;}
    let end;
    while((end=buffer.indexOf('\n'))>=0){
      const line=buffer.slice(0,end);buffer=buffer.slice(end+1);
      let answer;try{answer=JSON.parse(line);}catch{continue;}
      const item=pending.get(answer.id);if(!item)continue;
      clearTimeout(item.timer);pending.delete(answer.id);
      answer.error?item.reject(Error('Emotion model unavailable')):item.resolve(answer);
    }
  });
  worker.on('error',()=>{worker=null;rejectAll();});
  worker.on('exit',()=>{worker=null;buffer='';rejectAll();});
  return worker;
}

export function inferEmotion(text){
  const child=startWorker(),id=++sequence;
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('Emotion model timed out'));child.kill();},90000);
    pending.set(id,{resolve,reject,timer});
    child.stdin.write(JSON.stringify({id,text})+'\n',error=>{if(error){clearTimeout(timer);pending.delete(id);reject(Error('Emotion model unavailable'));}});
  });
}

export function warmEmotion(){try{startWorker();}catch{}}
export function stopEmotion(){if(worker){worker.kill();worker=null;}rejectAll();}

export async function handleEmotion(req,res){
  if(new URL(req.url,'http://localhost').pathname!=='/api/emotion')return false;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.writeHead(405,{Allow:'POST'}).end(JSON.stringify({error:'Method not allowed'}));return true;}
  const origin=req.headers.origin;
  if(origin && origin!==`http://${req.headers.host}`){res.writeHead(403).end(JSON.stringify({error:'Forbidden'}));return true;}
  let body='';
  try{for await(const chunk of req){body+=chunk;if(body.length>8192)throw Error('Too large');}
    const data=JSON.parse(body);
    if(data?.language!=='en'||typeof data?.text!=='string'||!data.text.trim()||data.text.length>2000)throw Error('Invalid input');
    const result=await inferEmotion(data.text.trim());
    res.writeHead(200).end(JSON.stringify(result));
  }catch(error){res.writeHead(error.message==='Invalid input'?400:error.message==='Too large'?413:503).end(JSON.stringify({error:error.message==='Invalid input'?'Invalid input':error.message==='Too large'?'Too large':'Emotion model unavailable'}));}
  return true;
}
