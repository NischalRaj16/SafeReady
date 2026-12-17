import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

try{
  for(const line of readFileSync(new URL('./.env',import.meta.url),'utf8').split(/\r?\n/)){
    const m=line.match(/^\s*(GROQ_API_KEY|GROQ_MODEL|SAFEREADY_GROQ_API_KEY|SAFEREADY_GROQ_MODEL)\s*=\s*(.*?)\s*$/);
    if(m && !process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,'');
  }
}catch{}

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

const VALID_EMOTIONS=['Panic','Anxiety','Anger','Sadness','Calm'];
const PANIC_RE=/\b(panic\w*|trapped|cannot breathe|can't breathe|choking|suffocat\w*|smoke|fire|flames|burning|explosion|collapse\w*|shaking|earthquake|tsunami|drowning|bleeding|help me|save me|sos|emergency|rescue|terrified|horrified|freaking out|heart racing|hyperventilat\w*|losing control|going to die|gonna die|screaming)\b/i;
const ANGER_RE=/\b(angry|anger|furious|enraged|rage|mad|pissed|outraged|frustrat\w*|irritat\w*|annoyed|hate|unacceptable|ridiculous)\b/i;
const SADNESS_RE=/\b(sad|depress\w*|hopeless|helpless|lonely|alone|crying|cry|tears|heartbroken|miserable|grief|grieving|devastated|lost everything|empty|miss my)\b/i;
const ANXIETY_RE=/\b(anxious|anxiety|scared|afraid|frightened|worried|worry\w*|nervous|uneasy|on edge|restless|uncertain|overwhelm\w*|stressed|stress\w*|panicky|shaken|dizzy|can't reach|cannot reach)\b/i;

function classifyEmotionFallback(text){
  const s=String(text||'');
  if(PANIC_RE.test(s))return 'Panic';
  if(ANGER_RE.test(s))return 'Anger';
  if(SADNESS_RE.test(s))return 'Sadness';
  if(ANXIETY_RE.test(s))return 'Anxiety';
  return 'Calm';
}

async function inferGroqEmotion(text){
  const groqKey=process.env.GROQ_API_KEY||process.env.SAFEREADY_GROQ_API_KEY;
  if(!groqKey)return null;
  const model=process.env.GROQ_MODEL||process.env.SAFEREADY_GROQ_MODEL||'llama-3.3-70b-versatile';
  const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{
    method:'POST',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+groqKey},
    body:JSON.stringify({
      model,
      temperature:0,
      max_tokens:10,
      messages:[
        {role:'system',content:'Classify the emotional tone of the user message into exactly one word from: Panic, Anxiety, Anger, Sadness, Calm. Reply with only that single word.'},
        {role:'user',content:text}
      ]
    }),
    signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)return null;
  const data=await response.json();
  const raw=(data?.choices?.[0]?.message?.content||'').trim().replace(/[^a-z]/gi,'');
  const match=VALID_EMOTIONS.find(e=>e.toLowerCase()===raw.toLowerCase());
  return match?{emotion:match,model:'groq-'+model,language:'en'}:null;
}

function inferLocalEmotion(text){
  const child=startWorker(),id=++sequence;
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('Emotion model timed out'));child.kill();},90000);
    pending.set(id,{resolve,reject,timer});
    child.stdin.write(JSON.stringify({id,text})+'\n',error=>{if(error){clearTimeout(timer);pending.delete(id);reject(Error('Emotion model unavailable'));}});
  });
}

export async function inferEmotion(text,{localOnly=false}={}){
  try{
    return await inferLocalEmotion(text);
  }catch{
    if(!localOnly){
      try{
        const groqResult=await inferGroqEmotion(text);
        if(groqResult)return groqResult;
      }catch{}
    }
    return {emotion:classifyEmotionFallback(text),model:'rule-fallback',language:'en'};
  }
}

export function warmEmotion(){try{startWorker();}catch{}}
export function stopEmotion(){if(worker){worker.kill();worker=null;}rejectAll();}

export async function handleEmotion(req,res){
  if(new URL(req.url,'http://localhost').pathname!=='/api/emotion')return false;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Connection','close');
  if(req.method!=='POST'){res.writeHead(405,{Allow:'POST'}).end(JSON.stringify({error:'Method not allowed'}));return true;}
  const origin=req.headers.origin;
  if(origin && origin!==`http://${req.headers.host}` && origin!==`https://${req.headers.host}`){res.writeHead(403).end(JSON.stringify({error:'Forbidden'}));return true;}
  let body='';
  try{for await(const chunk of req){body+=chunk;if(body.length>8192)throw Error('Too large');}
    const data=JSON.parse(body);
    if(data?.language!=='en'||typeof data?.text!=='string'||!data.text.trim()||data.text.length>2000)throw Error('Invalid input');
    const result=await inferEmotion(data.text.trim(),{localOnly:data.localOnly===true});
    res.writeHead(200).end(JSON.stringify(result));
  }catch(error){res.writeHead(error.message==='Invalid input'?400:error.message==='Too large'?413:503).end(JSON.stringify({error:error.message==='Invalid input'?'Invalid input':error.message==='Too large'?'Too large':'Emotion model unavailable'}));}
  return true;
}
