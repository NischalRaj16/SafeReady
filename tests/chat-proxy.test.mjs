import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {createChatHandler} from '../chat-proxy.mjs';
import {createMemoryClient,categoryFromNote} from '../chat-memory.mjs';
import {openMcp} from '../chat-mcp-client.mjs';

const streamResponse=()=>new Response('data: {"choices":[{"delta":{"content":"Hello there."}}]}\n\ndata: [DONE]\n\n',{status:200,headers:{'Content-Type':'text/event-stream'}});
async function serve(handler,body,headers={},path='/api/chat'){
  const server=http.createServer((req,res)=>handler(req,res));server.listen(0,'127.0.0.1');await once(server,'listening');
  try{return await fetch(`http://127.0.0.1:${server.address().port}${path}`,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});}
  finally{server.close();}
}

test('chat rejects missing verified session without calling providers',async()=>{
  const handler=createChatHandler({getIdentity:()=>null,env:{},fetcher:()=>{throw Error('provider called');}});
  const response=await serve(handler,{message:'Hello',memoryOptIn:false});
  assert.equal(response.status,401);
});

test('chat rejects cross-origin requests before contacting providers',async()=>{
  const handler=createChatHandler({getIdentity:()=>({userId:'user-a'}),env:{SAFEREADY_GROQ_API_KEY:'test-only'},fetcher:()=>{throw Error('provider called');}});
  const response=await serve(handler,{message:'Hello',memoryOptIn:false},{Origin:'https://other.example'});
  assert.equal(response.status,403);
});

test('crisis options precede restricted streamed reply and skip Mem0/MCP',async()=>{
  let calls=0;
  const handler=createChatHandler({getIdentity:()=>({userId:'user-a'}),env:{SAFEREADY_GROQ_API_KEY:'test-only'},fetcher:async(url,options)=>{calls++;assert.match(url,/api\.groq\.com/);assert.equal(JSON.parse(options.body).tools,undefined);return streamResponse();},memory:{search:()=>{throw Error('memory used');}},mcpFactory:()=>{throw Error('mcp used');}});
  const response=await serve(handler,{message:'I want to kill myself',memoryOptIn:true});
  const text=await response.text();
  assert.equal(response.status,200);
  assert.ok(text.indexOf('event: crisis')<text.indexOf('event: token'));
  assert.match(text,/tel:119/);
  assert.match(text,/tel:1925/);
  assert.equal(calls,1);
});

test('a phrase the in-page check already treats as crisis also opens the crisis card here',async()=>{
  const handler=createChatHandler({getIdentity:()=>({userId:'user-a'}),env:{SAFEREADY_GROQ_API_KEY:'test-only'},fetcher:async()=>streamResponse()});
  const text=await (await serve(handler,{message:'There is no reason to live.',memoryOptIn:false})).text();
  assert.match(text,/event: crisis/);
  assert.match(text,/tel:1925/);
});

test('memory lookup uses authenticated ID and no client supplied ID',async()=>{
  let filters,modelMessages;
  const fetcher=async(url,options)=>{
    if(url.includes('mem0.ai')){filters=JSON.parse(options.body).filters;return new Response(JSON.stringify({results:[{user_id:'real-user',memory:'Mood score 3 of 5; context category: grounding.'},{user_id:'other-user',memory:'Private fact'}]}),{status:200});}
    modelMessages=JSON.parse(options.body).messages;return streamResponse();
  };
  const handler=createChatHandler({getIdentity:()=>({userId:'real-user'}),env:{SAFEREADY_GROQ_API_KEY:'test-only',SAFEREADY_MEM0_API_KEY:'test-only'},fetcher,memory:createMemoryClient({key:'test-only',fetcher})});
  const response=await serve(handler,{message:'Hello',memoryOptIn:true,user_id:'other-user'});
  assert.equal(response.status,200);await response.text();
  assert.deepEqual(filters,{user_id:'real-user'});
  assert.match(JSON.stringify(modelMessages),/context category: grounding/);
  assert.doesNotMatch(JSON.stringify(modelMessages),/Private fact/);
});

test('mood memory stores only score and category, never raw note',async()=>{
  let body;
  const client=createMemoryClient({key:'test-only',fetcher:async(_url,options)=>{body=JSON.parse(options.body);return new Response('{}',{status:200});}});
  await client.logMood('user-a',3,'Exam stress. My email is student@example.com and phone +886912345678');
  assert.equal(categoryFromNote('Exam stress'),'school');
  assert.equal(body.user_id,'user-a');
  assert.match(JSON.stringify(body),/school/);
  assert.doesNotMatch(JSON.stringify(body),/student@example\.com|886912345678|Exam stress/);
});
test('reviewed coping memory stores an approved code after opt-in',async()=>{
  let stored;
  const memory=createMemoryClient({key:'test-only',fetcher:async(_url,options)=>{stored=JSON.parse(options.body);return new Response('{}',{status:200});}});
  const handler=createChatHandler({getIdentity:async()=>({userId:'verified-user'}),env:{SAFEREADY_MEM0_API_KEY:'test-only'},memory});
  const response=await serve(handler,{memoryOptIn:true,type:'coping',value:'five_senses_grounding'}, {}, '/api/memory');
  assert.equal(response.status,200);
  assert.equal(stored.user_id,'verified-user');
  assert.match(stored.messages[0].content,/Reviewed coping strategy: five_senses_grounding/);
  assert.equal((await serve(handler,{memoryOptIn:false,type:'coping',value:'five_senses_grounding'}, {}, '/api/memory')).status,400);
  assert.equal((await serve(handler,{memoryOptIn:true,type:'goal',value:'send my email'}, {}, '/api/memory')).status,400);
});

test('private MCP stdio server lists and runs coping tool',async()=>{
  const client=await openMcp({userId:'test-user',memoryEnabled:false,env:{}});
  try{
    const tools=await client.listTools();assert.deepEqual(tools.map(tool=>tool.name),['get_coping_exercise']);
    const result=await client.callTool('get_coping_exercise',{emotion:'panic'});
    assert.match(result.content[0].text,/physically safe/);
  }finally{client.close();}
});

test('Groq tool request is executed through the MCP client before streaming',async()=>{
  let toolUsed='',requests=0;
  const mcpFactory=async()=>({
    listTools:async()=>[{name:'get_coping_exercise',description:'Grounding',inputSchema:{type:'object',properties:{emotion:{type:'string'}}}}],
    callTool:async(name,args)=>{toolUsed=name+':'+args.emotion;return {content:[{type:'text',text:'Breathe slowly.'}]};},close:()=>{},
  });
  const fetcher=async(_url,options)=>{
    requests++;
    if(requests===1)return new Response(JSON.stringify({choices:[{message:{content:null,tool_calls:[{id:'call-1',type:'function',function:{name:'get_coping_exercise',arguments:'{"emotion":"anxiety"}'}}]}}]}),{status:200});
    assert.match(JSON.stringify(JSON.parse(options.body).messages),/Breathe slowly/);
    return streamResponse();
  };
  const handler=createChatHandler({getIdentity:()=>({userId:'tool-user'}),env:{SAFEREADY_GROQ_API_KEY:'test-only'},fetcher,mcpFactory});
  const response=await serve(handler,{message:'Please suggest a breathing exercise for anxiety',memoryOptIn:false});
  assert.equal(response.status,200);assert.match(await response.text(),/Hello there/);
  assert.equal(toolUsed,'get_coping_exercise:anxiety');assert.equal(requests,2);
});
