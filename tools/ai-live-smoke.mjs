import {spawn} from 'node:child_process';
import {once} from 'node:events';

const host='http://127.0.0.1:11537';
const ollama=spawn('C:/Users/kraj8/AppData/Local/Programs/Ollama/ollama.exe',['serve'],{
  env:{...process.env,OLLAMA_HOST:host,OLLAMA_NO_CLOUD:'1',OLLAMA_LLM_LIBRARY:'cpu',OLLAMA_VULKAN:'false',CUDA_VISIBLE_DEVICES:'-1'},stdio:['ignore','ignore','pipe'],windowsHide:true
});
let logs='';ollama.stderr.on('data',chunk=>{logs=(logs+chunk).slice(-3000);});
try{
  let ready=false;
  for(let i=0;i<30;i++){
    try{const response=await fetch(host+'/api/tags',{signal:AbortSignal.timeout(1000)});if(response.ok){const data=await response.json();console.log('Ollama models:',data.models.map(m=>m.name).join(', '));ready=true;break;}}catch{}
    await new Promise(resolve=>setTimeout(resolve,500));
  }
  if(!ready)throw Error('Ollama did not start: '+logs);
  process.env.SAFEREADY_OLLAMA_HOST=host;
  process.env.SAFEREADY_OLLAMA_MODEL='gemma3:1b';
  const {server}=await import('../server.mjs');
  server.listen(0,'127.0.0.1');await once(server,'listening');
  try{
    const base='http://127.0.0.1:'+server.address().port;
    const response=await fetch(base+'/api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'chat',language:'English',reportLanguage:'en',report:'The building is shaking now and I am scared.',question:'What should I do first?',emotion:'Panic',provider:'local'}),signal:AbortSignal.timeout(100000)});
    const data=await response.json();
    console.log('Chat HTTP',response.status,'model',data.model||'', 'answer',data.text||data.reason);
    if(!response.ok||!data.text)throw Error('Live chat failed. Ollama logs: '+logs);
  }finally{await new Promise(resolve=>server.close(resolve));}
}finally{ollama.kill();}
