import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';

test('actual HTTP server authenticates web and mobile chat, streams, and saves reviewed memory',async()=>{
  const originalFetch=globalThis.fetch;
  const previous={...process.env};
  const calls=[];
  process.env.SAFEREADY_AUTH_URL='https://example.supabase.co';
  process.env.SAFEREADY_AUTH_PUBLISHABLE_KEY='sb_publishable_test';
  process.env.SAFEREADY_GROQ_API_KEY='test-only';
  process.env.SAFEREADY_MEM0_API_KEY='test-only';
  globalThis.fetch=async(url,options={})=>{
    const address=String(url);calls.push({address,body:options.body?JSON.parse(options.body):null});
    if(address.endsWith('/auth/v1/token?grant_type=password'))return new Response(JSON.stringify({access_token:'a'.repeat(32),expires_in:3600,user:{id:'person-1',email:'person@example.com',email_confirmed_at:'2026-01-01T00:00:00Z'}}),{status:200});
    if(address.endsWith('/auth/v1/user'))return new Response(JSON.stringify({id:'person-1',email_confirmed_at:'2026-01-01T00:00:00Z'}),{status:200});
    if(address.endsWith('/memories/add/'))return new Response('{}',{status:200});
    if(address.endsWith('/memories/search/'))return new Response(JSON.stringify({results:[]}),{status:200});
    if(address.endsWith('/chat/completions'))return new Response('data: {"choices":[{"delta":{"content":"Hello from Captain Cat."}}]}\n\ndata: [DONE]\n\n',{status:200});
    throw Error('Unexpected provider: '+address);
  };
  const {server}=await import('../server.mjs');
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const post=(path,body,headers={})=>originalFetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  try{
    const denied=await post('/api/chat',{message:'Hello',memoryOptIn:false});
    assert.equal(denied.status,401);
    const login=await post('/api/account/login',{email:'person@example.com',password:'valid password'});
    assert.equal(login.status,200);
    const cookie=login.headers.get('set-cookie').split(';')[0];
    const chat=await post('/api/chat',{message:'Hello',history:[],memoryOptIn:false},{Cookie:cookie});
    assert.equal(chat.status,200);assert.match(await chat.text(),/Hello from Captain Cat/);
    const mobile=await post('/api/chat',{message:'Hello again',history:[],memoryOptIn:false},{Authorization:'Bearer '+('a'.repeat(32))});
    assert.equal(mobile.status,200);assert.match(await mobile.text(),/event: token/);
    const saved=await post('/api/memory',{memoryOptIn:true,type:'goal',value:'prepare_emergency_plan'},{Authorization:'Bearer '+('a'.repeat(32))});
    assert.equal(saved.status,200);
    const memoryCall=calls.find(call=>call.address.endsWith('/memories/add/'));
    assert.equal(memoryCall.body.user_id,'person-1');
    assert.equal(memoryCall.body.messages[0].content,'Reviewed goal: prepare_emergency_plan.');
    const before=calls.filter(call=>call.address.includes('mem0.ai')).length;
    const crisis=await post('/api/chat',{message:'I want to kill myself',memoryOptIn:true},{Cookie:cookie});
    const events=await crisis.text();
    assert.ok(events.indexOf('event: crisis')<events.indexOf('event: token'));
    assert.equal(calls.filter(call=>call.address.includes('mem0.ai')).length,before);
  }finally{
    await new Promise(resolve=>server.close(resolve));
    globalThis.fetch=originalFetch;
    for(const key of ['SAFEREADY_AUTH_URL','SAFEREADY_AUTH_PUBLISHABLE_KEY','SAFEREADY_GROQ_API_KEY','SAFEREADY_MEM0_API_KEY'])if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];
  }
});
