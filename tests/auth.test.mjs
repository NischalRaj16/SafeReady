import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { mkdtemp,rm,readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createAuthHandler,authConfig } from '../auth.mjs';

const env={SAFEREADY_AUTH_URL:'https://example.supabase.co',SAFEREADY_AUTH_PUBLISHABLE_KEY:'sb_publishable_test'};
function userResponse(confirmed=true) {
  return {access_token:'test-access',expires_in:3600,user:{id:'user-123',email:'person@example.com',email_confirmed_at:confirmed?'2026-01-01T00:00:00Z':null}};
}
test('mobile bearer identity is verified with Supabase and requires confirmed email',async()=>{
  const calls=[];
  const handler=createAuthHandler({env,fetcher:async(url,options)=>{
    calls.push({url,authorization:options.headers.Authorization});
    return new Response(JSON.stringify({id:'user-123',email_confirmed_at:'2026-01-01T00:00:00Z'}),{status:200});
  }});
  assert.deepEqual(await handler.getVerifiedMobileIdentity({headers:{authorization:'Bearer '+('a'.repeat(32))}}),{userId:'user-123'});
  assert.match(calls[0].url,/\/auth\/v1\/user$/);
  assert.equal(calls[0].authorization,'Bearer '+('a'.repeat(32)));
  assert.equal(await handler.getVerifiedMobileIdentity({headers:{authorization:'Bearer short'}}),null);
});
async function setup(fetcher) {
  const handler=createAuthHandler({env,fetcher});
  const server=http.createServer(async(req,res)=>{if(!await handler(req,res)){res.writeHead(404).end();}});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/api/account/';
  const request=async(action,body,headers={})=>{
    const res=await fetch(base+action,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...headers},body:body?JSON.stringify(body):undefined});
    return {status:res.status,cookie:res.headers.get('set-cookie'),body:await res.json()};
  };
  return {server,request};
}
test('unverified registrations cannot create a session; OTP and password sign-in create HttpOnly local sessions',async()=>{
  const calls=[];
  const app=await setup(async(url,options)=>{
    calls.push({url,body:JSON.parse(options.body||'{}')});
    return new Response(JSON.stringify(url.endsWith('/signup')?{user:{id:'1'}}:userResponse()),{status:200});
  });
  try{
    const registration=await app.request('signup',{email:'person@example.com',password:'a good password'});
    assert.equal(registration.status,200);assert.equal(registration.cookie,null);
    const verified=await app.request('verify',{email:'person@example.com',code:'123456'});
    assert.equal(verified.status,200);assert.match(verified.cookie,/HttpOnly/);assert.match(verified.cookie,/SameSite=Strict/);
    assert.equal(calls.at(-1).body.type,'email');
    const status=await app.request('status',null,{Cookie:verified.cookie.split(';')[0]});
    assert.equal(status.body.signedIn,true);
    const logout=await app.request('logout',{}, {Cookie:verified.cookie.split(';')[0]});
    assert.equal(logout.status,200);
    assert.notEqual((await app.request('status',null,{Cookie:verified.cookie.split(';')[0]})).body.signedIn,true);
    const login=await app.request('login',{email:'person@example.com',password:'a good password'});
    assert.equal(login.status,200);assert.ok(!JSON.stringify(login.body).includes('test-access'));
  }finally{app.server.close();}
});
test('enforces provider confirmation and protects account changes against cross-origin requests',async()=>{
  const app=await setup(async(url)=>new Response(JSON.stringify(url.endsWith('/signup')?userResponse():userResponse(false)),{status:200}));
  try{
    const signup=await app.request('signup',{email:'person@example.com',password:'a good password'});
    assert.equal(signup.status,503);assert.equal(signup.body.error,'verification_disabled');
    assert.equal((await app.request('login',{email:'person@example.com',password:'a good password'})).status,401);
    assert.equal((await app.request('recover',{email:'person@example.com'},{Origin:'https://other.example'})).status,403);
  }finally{app.server.close();}
});
test('recovery requires the emailed code and prevents using a normal session to reset passwords',async()=>{
  const app=await setup(async(url,options)=>new Response(JSON.stringify(url.endsWith('/user')?{id:'1'}:userResponse()),{status:200}));
  try{
    const login=await app.request('login',{email:'person@example.com',password:'a good password'});
    assert.equal((await app.request('reset',{password:'a new password'},{Cookie:login.cookie.split(';')[0]})).status,401);
    const verified=await app.request('verify',{email:'person@example.com',code:'123456',kind:'recovery'});
    assert.equal(verified.body.recovery,true);
    const reset=await app.request('reset',{password:'a new password'},{Cookie:verified.cookie.split(';')[0]});
    assert.equal(reset.status,200);
    assert.equal((await app.request('reset',{password:'a new password'},{Cookie:verified.cookie.split(';')[0]})).status,401);
  }finally{app.server.close();}
});
test('accepts only an unused project-hosted recovery link and never forwards a foreign URL',async()=>{
  const calls=[];
  const app=await setup(async(url,options)=>{
    calls.push(JSON.parse(options.body||'{}'));
    return new Response(JSON.stringify(userResponse()),{status:200});
  });
  try{
    const token='a'.repeat(64);
    const good=env.SAFEREADY_AUTH_URL+'/auth/v1/verify?token='+token+'&type=recovery';
    const verified=await app.request('verify',{email:'person@example.com',code:good,kind:'recovery'});
    assert.equal(verified.status,200);assert.equal(calls.at(-1).token_hash,token);assert.equal(calls.at(-1).type,'recovery');
    const before=calls.length;
    assert.equal((await app.request('verify',{email:'person@example.com',code:good.replace('example.supabase.co','evil.example'),kind:'recovery'})).status,400);
    assert.equal((await app.request('verify',{email:'person@example.com',code:good.replace('recovery','signup'),kind:'recovery'})).status,400);
    assert.equal(calls.length,before);
    assert.equal((await app.request('verify',{email:'wrong@example.com',code:good,kind:'recovery'})).status,401);
  }finally{app.server.close();}
});
test('configuration rejects non-Supabase hosts and privileged API keys',()=>{
  assert.ok(authConfig(env));
  assert.equal(authConfig({...env,SAFEREADY_AUTH_URL:'https://example.com'}),null);
  assert.equal(authConfig({...env,SAFEREADY_AUTH_PUBLISHABLE_KEY:'sb_secret_bad'}),null);
  const jwt='e30.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.x';
  assert.equal(authConfig({...env,SAFEREADY_AUTH_PUBLISHABLE_KEY:jwt}),null);
});
test('local setup stores public configuration once and rejects privileged or cross-origin setup',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'safeready-auth-'));
  const file=path.join(dir,'config.json');
  const handler=createAuthHandler({env:{},configFile:file});
  const server=http.createServer(async(req,res)=>{if(!await handler(req,res))res.writeHead(404).end();});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/api/account/';
  const setup=async(body,origin)=>fetch(base+'setup',{method:'POST',headers:{'Content-Type':'application/json',...(origin?{Origin:origin}:{})},body:JSON.stringify(body)});
  try{
    assert.equal((await fetch(base+'status')).status,503);
    assert.equal((await setup({url:env.SAFEREADY_AUTH_URL,key:'sb_secret_no'})).status,400);
    assert.equal((await setup({url:env.SAFEREADY_AUTH_URL,key:env.SAFEREADY_AUTH_PUBLISHABLE_KEY},'https://other.example')).status,403);
    assert.equal((await setup({url:env.SAFEREADY_AUTH_URL,key:env.SAFEREADY_AUTH_PUBLISHABLE_KEY})).status,200);
    assert.equal(JSON.parse(await readFile(file,'utf8')).SAFEREADY_AUTH_URL,env.SAFEREADY_AUTH_URL);
    assert.equal((await fetch(base+'status')).status,200);
    assert.equal((await setup({url:env.SAFEREADY_AUTH_URL,key:env.SAFEREADY_AUTH_PUBLISHABLE_KEY})).status,409);
  }finally{await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});}
});
