import {spawn} from 'node:child_process';
import readline from 'node:readline';
import {fileURLToPath} from 'node:url';

export async function openMcp({userId,memoryEnabled=false,env=process.env}={}){
  const file=fileURLToPath(new URL('./chat-mcp-server.mjs',import.meta.url));
  const child=spawn(process.execPath,[file],{stdio:['pipe','pipe','ignore'],windowsHide:true,env:{...env,SAFEREADY_CHAT_USER_ID:userId,SAFEREADY_CHAT_MEMORY_ENABLED:memoryEnabled?'1':'0'}});
  const pending=new Map();let next=0,closed=false;
  readline.createInterface({input:child.stdout,crlfDelay:Infinity}).on('line',line=>{
    let data;try{data=JSON.parse(line);}catch{return;}
    const item=pending.get(data.id);if(!item)return;
    pending.delete(data.id);clearTimeout(item.timer);
    data.error?item.reject(Error(data.error.message||'mcp_error')):item.resolve(data.result);
  });
  child.on('exit',()=>{closed=true;for(const [id,item] of pending){clearTimeout(item.timer);item.reject(Error('mcp_closed'));pending.delete(id);}});
  const request=(method,params={})=>new Promise((resolve,reject)=>{
    if(closed)return reject(Error('mcp_closed'));
    const id=++next,timer=setTimeout(()=>{pending.delete(id);reject(Error('mcp_timeout'));child.kill();},7000);
    pending.set(id,{resolve,reject,timer});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
  });
  const close=()=>{if(!closed){child.stdin.end();child.kill();closed=true;}};
  try{
    await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'safeready-proxy',version:'1.0.0'}});
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
    return {listTools:async()=>(await request('tools/list')).tools,callTool:async(name,args)=>(await request('tools/call',{name,arguments:args})),close};
  }catch(error){close();throw error;}
}
