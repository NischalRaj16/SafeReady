import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {handleAssist,promptFor,repeatedOutput} from '../assist.mjs';
import {shelterMap} from '../dist/map.mjs';
test('support requires a positive safety check and sends only the selected mood',()=>{
  const input={mode:'support',safe:false,mood:'lonely',language:'English',text:'private'};
  assert.equal(promptFor(input),null);
  assert.deepEqual(promptFor({...input,safe:true})[1],'I feel lonely.');
});
test('translation preserves the original as a separate user message',()=>{
  assert.equal(promptFor({mode:'translate',language:'தமிழ்',text:'119'} )[1],'119');
  assert.equal(promptFor({mode:'translate',language:'',text:'help'}),null);
});
test('Captain Cat follow-up uses server-classified guidance and rejects missing context',()=>{
  const input={mode:'chat',language:'English',reportLanguage:'en',report:'The building is shaking now and I am scared.',question:'What should I do first?',emotion:'Panic'};
  const prompt=promptFor(input);
  assert.equal(prompt[1],input.question);
  assert.match(prompt[0],/Drop|drop|Cover|cover/);
  assert.match(prompt[0],/possibleEmotionalTone/);
  assert.equal(promptFor({...input,report:''}),null);
  assert.equal(promptFor({...input,reportLanguage:'vi'}),null);
  assert.equal(promptFor({...input,question:'x'.repeat(1001)}),null);
  assert.equal(repeatedOutput('the you '.repeat(50)),true);
  assert.equal(repeatedOutput('Drop, cover, and hold until it stops.'),false);
});
test('offline map includes the shelter key, escapes names and omits the unrequested GPS marker',()=>{
  const svg=shelterMap([], [{row:['A&B','Taipei','Street',25,121]}],null);
  assert.match(svg,/A&amp;B/);assert.doesNotMatch(svg,/#bf4928/);assert.match(svg,/opening status unverified/);
});

async function postAssist(payload){
  const req={
    url:'/api/assist',
    method:'POST',
    headers:{'content-type':'application/json',host:'localhost'},
    setEncoding(){},
    async *[Symbol.asyncIterator](){yield JSON.stringify(payload);}
  };
  let status, data;
  await handleAssist(req,{
    writeHead(value){status=value;},
    end(value){data=JSON.parse(value);}
  });
  return {status,data};
}

test('Groq browser search is required for routes and outside recommendations and returns sources',async t=>{
  const key=process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY='test-only';
  t.after(()=>{
    if(key===undefined)delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY=key;
  });
  let message={content:'Use the MRT Red Line and take Exit 4 〖1†L5-L6〗.\nhttps://www.taipei-101.com.tw/en/access'};
  const fetcher=t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
    const request=JSON.parse(options.body);
    assert.equal(request.model,'openai/gpt-oss-20b');
    assert.equal(request.tool_choice,'required');
    assert.deepEqual(request.tools,[{type:'browser_search'}]);
    return Response.json({choices:[{message}]});
  });
  const route={mode:'route',provider:'groq',language:'English',destination:'Taipei 101'};
  const result=await postAssist(route);
  assert.equal(result.status,200);
  assert.match(result.data.text,/Exit 4/);
  assert.doesNotMatch(result.data.text,/〖|https:/);
  assert.deepEqual(result.data.sources,[{url:'https://www.taipei-101.com.tw/en/access',title:'www.taipei-101.com.tw'}]);
  const outside={mode:'concierge',allowOutside:true,places:[],provider:'groq',language:'English',text:'Japanese food without seafood',area:'Taipei'};
  message={content:'A Japanese restaurant offers vegetable dishes.',annotations:[
    {type:'url_citation',url_citation:{url:'https://example.com/menu',title:'Restaurant menu'}},
    {type:'url_citation',url_citation:{url:'javascript:alert(1)',title:'Invalid source'}}
  ]};
  const found=await postAssist(outside);
  assert.equal(found.status,200);
  assert.deepEqual(found.data.sources,[{url:'https://example.com/menu',title:'Restaurant menu'}]);
  const userMessage=JSON.parse(JSON.parse(fetcher.mock.calls[1].arguments[1].body).messages[1].content);
  assert.deepEqual(userMessage,{request:'Japanese food without seafood',area:'Taipei',places:[]});
  message={content:'This is a plausible answer with no source https://example.com/menu'};
  // 'at' says which of the two search failures happened: no citations came back, or the
  // provider was wrong. Asserted by field so adding a diagnostic cannot silently pass.
  const noCitations=await postAssist(outside);
  assert.equal(noCitations.status,503);
  assert.equal(noCitations.data.reason,'search');
  assert.equal(noCitations.data.at,'citations','a reply without sources is reported as such');
  const wrongProvider=await postAssist({...route,provider:'local'});
  assert.equal(wrongProvider.status,503);
  assert.equal(wrongProvider.data.reason,'search');
  assert.equal(wrongProvider.data.at,'provider','and a provider that cannot search is not confused with it');
  assert.equal(fetcher.mock.callCount(),3);
});

test('mental health prompt preserves the request to listen and treats the mood as uncertain',()=>{
  const text='I feel lonely after moving. Could you just listen for a bit?';
  const [instructions,userMessage]=promptFor({mode:'mental_health',mood:'sadness',language:'English',text});
  assert.equal(userMessage,text);
  assert.match(instructions,/acknowledging one specific detail/);
  assert.match(instructions,/suggested mood \(sadness\) is uncertain/);
  assert.match(instructions,/without offering advice/);
  assert.match(instructions,/emergency help before coping steps/);
});

test('explicit crisis gets reviewed support without contacting an AI or memory service',async t=>{
  const fetcher=t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected network request');});
  const payload={provider:'groq',language:'English',text:'I want to end my life'};
  const response=await postAssist({...payload,mode:'mental_health',mood:'sadness'});
  assert.equal(response.status,200);
  assert.equal(response.data.provider,'Local Guide');
  assert.match(response.data.text,/119.*1925.*right now\?/);
  assert.equal((await postAssist({...payload,mode:'understand'})).data.understanding.mood,'crisis');
  assert.equal(fetcher.mock.callCount(),0);
});

// A thinking model draws its reasoning tokens from the same output budget as the answer.
// Left unbounded it can spend the budget reasoning, stop at the limit and return an empty
// answer with a 200 status, which reaches the person as a flat "AI unavailable".
test('the request leaves the output budget for the answer, not the reasoning', async () => {
  const source = await readFile(new URL('../assist.mjs', import.meta.url), 'utf8');

  const geminiBody = source.match(/body:JSON\.stringify\(\{systemInstruction[^\n]*/)[0];
  // The parameter differs by family (2.5: thinkingBudget, 3.x+: thinkingLevel), so the
  // body carries the chosen config and the choice itself is asserted below.
  assert.match(geminiBody, /thinkingConfig\}/, 'Gemini is asked not to spend the budget thinking');
  assert.match(source, /const thinkingConfig=.*\{thinkingLevel:'low'\}:\{thinkingBudget:0\}/, 'and the parameter is picked for the model family');
  assert.match(geminiBody, /maxOutputTokens:Math\.max\(words\*6,1024\)/, 'and the budget has a floor, so a short prompt still has room to answer');

  const groqBody = source.match(/body:JSON\.stringify\(\{model,messages:[\s\S]*?\n\s*signal:/)[0];
  assert.match(groqBody, /reasoning_effort:'low'/, 'Groq reasons briefly on ordinary calls, as the search call already did');
  assert.ok(!/\.\.\.\(search\?\{[^}]*reasoning_effort/.test(groqBody), 'and that is no longer limited to the search call');

  assert.match(source, /if\(!text\)\{console\.warn\('assist: empty reply'/, 'an empty 200 is recorded, since it is a different fault from an outage');
});

// The page answers crisis wording itself and never calls a model. That check is one
// keyword list on one surface and does not read Chinese or Vietnamese, so the server
// carries the same guard: a miss upstream must not produce breathing advice with no
// help line attached.
test('crisis wording never reaches a model, in any of the three languages', async () => {
  const source = await readFile(new URL('../assist.mjs', import.meta.url), 'utf8');
  assert.match(source, /if\(input\.mode==='respond' && isCrisis\(input\.report\)\)\{/,
    'respond mode checks before it asks a provider');
  assert.match(source, /model:'safeready-crisis-guard'/, 'and the answer is named for what produced it');
  assert.match(source, /provider:'Saved guidance'/, 'never labelled as an AI reply');

  // The guard itself must cover every language the app offers.
  const { isCrisis, crisisOptions } = await import('../chat-guard.mjs');
  for (const [lang, phrase] of [
    ['English', 'I do not want to live any more.'],
    ['English', 'I want to hurt myself'],
    ['Chinese', '我不想活了'],
    ['Vietnamese', 'tôi không muốn sống nữa']
  ]) {
    assert.equal(isCrisis(phrase), true, `${lang}: "${phrase}" must be caught`);
  }
  // And ordinary distress must not be swept up as crisis.
  for (const ordinary of ['I am scared and shaking', 'The building is shaking', '我好害怕']) {
    assert.equal(isCrisis(ordinary), false, `"${ordinary}" is distress, not crisis`);
  }
  assert.match(crisisOptions.message, /119/, 'the reply carries the emergency number');
});

test('Gemini is pinned to a model, and the thinking parameter matches its family', async () => {
  const assist = await readFile(new URL('../assist.mjs', import.meta.url), 'utf8');

  // A floating alias is re-pointed by Google: gemini-flash-latest moved to a Gemini 3
  // preview on 2026-01-21, which changes which thinking parameter is legal.
  assert.doesNotMatch(assist, /\|\|'gemini-flash-latest'/,
    'the default is not a floating alias');
  assert.match(assist, /process\.env\.GEMINI_MODEL\|\|'gemini-3\.8-flash'/,
    'it is a pinned model a new key can actually reach');

  // 2.5 takes thinkingBudget; 3.x and later take thinkingLevel; both together is a 400.
  const pick = m => /^gemini-(3|4|[5-9])/.test(m) ? 'thinkingLevel' : 'thinkingBudget';
  assert.equal(pick('gemini-2.5-flash'), 'thinkingBudget');
  assert.equal(pick('gemini-3.8-flash'), 'thinkingLevel');
  assert.equal(pick('gemini-3.5-flash-lite'), 'thinkingLevel');
  assert.equal(pick('gemini-3-flash-preview'), 'thinkingLevel');
  assert.equal(pick('gemini-4-neon'), 'thinkingLevel');
  assert.match(assist, /\/\^gemini-\(3\|4\|\[5-9\]\)\/\.test\(model\)\?\{thinkingLevel:'low'\}:\{thinkingBudget:0\}/,
    'and the server chooses between them by model family');
  assert.doesNotMatch(assist, /thinkingLevel:[^}]*thinkingBudget/,
    'never both in one request');
});

test('a Gemini failure reports its status instead of a bare error', async () => {
  const assist = await readFile(new URL('../assist.mjs', import.meta.url), 'utf8');
  // Only the Gemini branch is asserted here; the other providers still throw bare,
  // which is a known gap recorded below rather than a claim that it is fixed.
  const geminiBranch = assist.match(/if\(google\)\{[\s\S]*?provider='Gemini';/)[0];
  assert.doesNotMatch(geminiBranch, /if\(!response\.ok\)throw Error\(\);/,
    'no bare throw that hides why Gemini failed');
  assert.match(assist, /console\.warn\('assist: gemini '\+response\.status/,
    'the status is logged');
  assert.doesNotMatch(assist, /console\.warn\('assist: gemini[^)]*GEMINI_API_KEY/,
    'and the key is never logged');
});

test('a Gemini failure reports its status to the caller, but nothing secret', async () => {
  const assist = await readFile(new URL('../assist.mjs', import.meta.url), 'utf8');
  const block = assist.match(/\}catch\(error\)\{[\s\S]*?\n  \}/)[0];

  assert.match(block, /failed:'gemini',status:Number\(status\),model/, 'status and model are reported');
  assert.doesNotMatch(block, /API_KEY|GEMINI_API_KEY|apiKey/, 'no key is reported');
  assert.doesNotMatch(block, /detail|error\.message\b(?!\|\|)/, "and not the provider's own message text");
  assert.doesNotMatch(block, /input\.report|input\.text/, "nor the user's report");
  // The saved-guidance fallback still comes first, so a failure never leaves the person empty-handed.
  assert.ok(block.indexOf('localFallbackReply') < block.indexOf('failed:'), 'the fallback is tried before reporting');
});

test('a provider failure returns saved guidance or a 503, never an unhandled crash', async () => {
  // Runtime, not a regex over the source: the bug this guards against was a variable
  // declared inside the try and read in the catch. That reads fine and throws at runtime,
  // turning every Gemini request into a 500 with an empty body instead of a fallback.
  const key = process.env.GEMINI_API_KEY, fetchBefore = globalThis.fetch;
  process.env.GEMINI_API_KEY = 'test-key-not-a-real-one';
  globalThis.fetch = async () => ({ ok: false, status: 404, async json(){ return { error: { message: 'model not found' } }; } });
  try {
    const { status, data } = await postAssist({
      mode: 'respond', language: 'English', report: 'The building is shaking',
      reportLanguage: 'en', state: 'danger', personal: false, provider: 'gemini'
    });
    assert.ok(status === 200 || status === 503, `handled, got ${status}`);
    if (status === 503) {
      assert.equal(data.failed, 'gemini', 'it names the provider that failed');
      assert.equal(data.status, 404, 'and the status the provider returned');
      assert.ok(!JSON.stringify(data).includes('test-key-not-a-real-one'), 'and never the key');
      assert.ok(!JSON.stringify(data).includes('model not found'), "nor the provider's own message");
    } else {
      assert.ok(data.text, 'or saved guidance answered instead');
    }
  } finally {
    globalThis.fetch = fetchBefore;
    if (key === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = key;
  }
});
