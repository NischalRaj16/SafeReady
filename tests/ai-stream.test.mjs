import test from 'node:test';
import assert from 'node:assert/strict';
import {streamAiChat} from '../dist/ai-stream.mjs';

test('web chat parses chunked crisis, token and completion events in order',async()=>{
  const parts=['event: crisis\ndata: {"calls":[{"number":"119"}]}\n\nevent: to','ken\ndata: {"text":"Hello"}\n\nevent: done\ndata: {}\n\n'];
  const body=new ReadableStream({start(controller){for(const part of parts)controller.enqueue(new TextEncoder().encode(part));controller.close();}});
  const seen=[];
  await streamAiChat({message:'help',memoryOptIn:false,onEvent:(name,data)=>seen.push([name,data]),fetcher:async(_url,options)=>{assert.deepEqual(JSON.parse(options.body),{message:'help',history:[],memoryOptIn:false});return new Response(body,{status:200});}});
  assert.deepEqual(seen.map(item=>item[0]),['crisis','token','done']);
  assert.equal(seen[1][1].text,'Hello');
});

test('web chat reports verified-login errors without exposing provider details',async()=>{
  await assert.rejects(streamAiChat({message:'hi',onEvent:()=>{},fetcher:async()=>new Response('{"error":"sign_in_required"}',{status:401})}),/sign_in_required/);
});
