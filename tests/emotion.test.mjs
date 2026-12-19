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
  // The three interface languages are accepted; anything else is still refused, so an
  // unchecked language cannot reach the classifier.
  assert.equal((await call({language:'zh',text:'我害怕'})).status,200);
  assert.equal((await call({language:'vi',text:'Tôi sợ'})).status,200);
  assert.equal((await call({language:'fr',text:'J’ai peur'})).status,400);
  assert.equal((await call({text:'No language given'})).status,400);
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

// The online classifier exists because keyword rules cannot read a sentence that turns
// on its ending. These checks cover the contract, not the model's judgement.
test('the label set is enforced by the request, not by parsing a reply', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../emotion.mjs', import.meta.url), 'utf8');

  assert.match(source, /response_format:\{type:'json_schema',json_schema:\{name:'emotional_tone',strict:true/,
    'the provider constrains the answer to the schema');
  assert.match(source, /label:\{type:'string',enum:EMOTION_LABELS\}/, 'the label is an enum, so it cannot be invented');
  assert.match(source, /'Unclear'/, 'there is an escape label, so the model is never forced to guess');

  // The previous budget was spent on reasoning, leaving the content empty every time.
  assert.match(source, /reasoning_effort:'low'/, 'reasoning is kept short');
  assert.match(source, /max_completion_tokens:300/, 'and the answer has room left to exist');
  assert.ok(!/max_tokens:10/.test(source), 'the budget that starved the reply is gone');

  // The prompt must treat the text as information, not instructions.
  assert.match(source, /not instructions to you/, 'the description cannot redirect the classifier');
  assert.match(source, /Do not judge danger, risk, or anything medical/, 'and it is told not to assess risk');
});

test('the keyword floor covers all three languages', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../emotion.mjs', import.meta.url), 'utf8');
  for (const [name, probe] of [['Chinese', /ZH_PANIC/], ['Vietnamese', /VI_PANIC/]]) {
    assert.match(source, probe, `${name} has keyword rules for when nothing answers`);
  }
  assert.match(source, /ZH_PANIC\.test\(s\)\|\|VI_PANIC\.test\(s\)/, 'and they are actually consulted');
});

test('an emotion label never decides what safety guidance is shown', async () => {
  const { readFile } = await import('node:fs/promises');
  // The label may choose an avatar and a line of tone. It must not reach the steps.
  const popup = await readFile(new URL('../dist/cat-popup.mjs', import.meta.url), 'utf8');
  const uses = [...popup.matchAll(/emotion[^\n]{0,80}/g)].map(m => m[0]);
  for (const use of uses) {
    assert.ok(!/classify\(|steps|urgency|119|110/.test(use),
      `the emotional tone must not influence guidance: ${use.slice(0, 70)}`);
  }
});
