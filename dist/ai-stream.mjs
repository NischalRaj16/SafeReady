// Browser SSE adapter for the authenticated SafeReady chat proxy.
export async function streamAiChat({message,history=[],memoryOptIn=false,signal,onEvent,fetcher=fetch}){
  const response=await fetcher('/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Accept:'text/event-stream'},body:JSON.stringify({message,history,memoryOptIn}),signal});
  if(!response.ok){let code='ai_unavailable';try{code=(await response.json()).error||code;}catch{}throw Error(code);}
  if(!response.body)throw Error('empty_stream');
  const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',doneEvent=false;
  const frame=raw=>{
    const lines=raw.split('\n'),name=lines.find(line=>line.startsWith('event:'))?.slice(6).trim()||'message';
    const payload=lines.filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trim()).join('\n');
    if(!payload)return;
    let data;try{data=JSON.parse(payload);}catch{throw Error('invalid_stream');}
    if(name==='done')doneEvent=true;
    onEvent(name,data);
  };
  try{
    while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});buffer=buffer.replaceAll('\r\n','\n');let end;while((end=buffer.indexOf('\n\n'))>=0){frame(buffer.slice(0,end));buffer=buffer.slice(end+2);}}
    buffer+=decoder.decode();if(buffer.trim())frame(buffer.trim());
    if(!doneEvent)throw Error('incomplete_stream');
  }finally{reader.releaseLock();}
}
