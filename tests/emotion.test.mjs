import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { server } from '../server.mjs';
import { stopEmotion } from '../emotion.mjs';

let base;
before(async()=>{server.listen(0,'127.0.0.1');await once(server,'listening');base='http://127.0.0.1:'+server.address().port;});
after(async()=>{stopEmotion();await new Promise(resolve=>server.close(resolve));});

test('emotion endpoint validates language, origin and input',async()=>{
  const call=(body,headers={})=>fetch(base+'/api/emotion',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  assert.equal((await call({language:'zh',text:'我害怕'})).status,400);
  assert.equal((await call({language:'en',text:'   '})).status,400);
  assert.equal((await call({language:'en',text:'Panic'},{Origin:'https://attacker.example'})).status,403);
  assert.equal((await call({language:'en',text:''},{Origin:base.replace('http:','https:')})).status,400);
  assert.equal((await fetch(base+'/api/emotion')).status,405);
  assert.equal((await fetch(base+'/models/emotion_roberta_base_v2/model.safetensors')).status,404);
});

test('Lena’s actual model identifies disaster panic locally',async t=>{
  const root=fileURLToPath(new URL('../',import.meta.url));
  const python=process.env.SAFEREADY_PYTHON||'python';
  const probe=spawnSync(python,['-c','import torch, transformers, safetensors'],{cwd:root,env:{...process.env,PYTHONPATH:path.join(root,'.python-packages')+(process.env.PYTHONPATH?path.delimiter+process.env.PYTHONPATH:'')},windowsHide:true,timeout:30000});
  if(probe.status!==0){t.skip('Python with PyTorch and model dependencies is unavailable in this environment');return;}
  const response=await fetch(base+'/api/emotion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language:'en',localOnly:true,text:'The hallway is full of smoke and I cannot breathe! We need a rescue team now.'})});
  assert.equal(response.status,200);
  const result=await response.json();
  assert.equal(result.emotion,'Panic');
  assert.equal(result.model,'emotion_roberta_base_v2');
  assert.equal(result.language,'en');
  assert.equal(response.headers.get('cache-control'),'no-store');
});
