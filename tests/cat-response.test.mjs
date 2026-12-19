import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { handleAssist, promptFor } from '../assist.mjs';
import { classify } from '../dist/engine.mjs';
import { CLOSING, pickProvider, fallbackResponse, responseRequest } from '../dist/cat-response.mjs';

async function postAssist(payload) {
  const req = {
    url: '/api/assist', method: 'POST', headers: { 'content-type': 'application/json', host: 'localhost' },
    setEncoding() {}, async *[Symbol.asyncIterator]() { yield JSON.stringify(payload); }
  };
  let status, data;
  await handleAssist(req, { writeHead(value) { status = value; }, end(value) { data = JSON.parse(value); } });
  return { status, data };
}

test('the response prompt answers the situation from reviewed guidance, in the right tone', () => {
  const base = { mode: 'respond', language: 'English', reportLanguage: 'en', report: 'I am under a typhoon' };
  const calm = promptFor({ ...base, state: 'calm' });
  assert.equal(calm[1], 'I am under a typhoon', 'the situation is sent as the user message');
  assert.match(calm[0], /shelter indoors away from windows/, 'the reviewed typhoon step is in the context');
  assert.match(calm[0], /clear and practical/);
  assert.match(promptFor({ ...base, state: 'danger' })[0], /calling 119 first/);
  assert.match(promptFor({ ...base, state: 'panic' })[0], /calming line/);
  assert.match(promptFor({ ...base, state: 'other' })[0], /clear and practical/, 'an unknown state is treated as calm');
  assert.match(calm[0], /Do not end by pointing to the guidance/, 'the closing line is added by the app, once');
  assert.equal(promptFor({ ...base, report: '' }), null);
  assert.equal(promptFor({ ...base, report: 'x'.repeat(2001) }), null);
  assert.equal(promptFor({ ...base, reportLanguage: 'vi' }), null);
});

test('the server returns the model reply and rejects runaway output', async t => {
  const key = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = 'test-only';
  t.after(() => { if (key === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = key; });
  let content = 'That sounds frightening. Stay indoors away from windows while the typhoon passes.';
  const fetcher = t.mock.method(globalThis, 'fetch', async (url, options) => {
    const request = JSON.parse(options.body);
    assert.equal(request.messages[1].content, 'I am under a typhoon');
    return Response.json({ choices: [{ message: { content } }] });
  });
  const input = { mode: 'respond', provider: 'groq', language: 'English', reportLanguage: 'en', report: 'I am under a typhoon', state: 'calm' };
  const ok = await postAssist(input);
  assert.equal(ok.status, 200);
  assert.equal(ok.data.text, content);
  content = 'Stay safe. '.repeat(120);
  assert.equal((await postAssist(input)).status, 503, 'a long or repetitive reply is not shown');
  assert.equal(fetcher.mock.callCount(), 2);
});

test('the page picks a reachable service and always has something to show', () => {
  assert.equal(pickProvider({ groq: true, gemini: true, localAi: true }), 'groq');
  assert.equal(pickProvider({ gemini: true, localAi: true }), 'gemini');
  assert.equal(pickProvider({ localAi: true }), 'local');
  assert.equal(pickProvider({}), null);
  const typhoon = classify('I am under a typhoon and I am scared', 'en');
  assert.match(fallbackResponse(typhoon), /frightening/);
  assert.match(fallbackResponse(typhoon), /shelter indoors/);
  for (const lang of ['en', 'vi', 'zh']) assert.ok(CLOSING[lang]);
  assert.equal(CLOSING.en, 'Look at Your guidance for more detail.');
});

test('the request carries the triage state and the language of the report', () => {
  const flood = classify('Water is rising around me', 'en');
  assert.equal(responseRequest({ lang: 'en', draft: 'Water is rising around me', result: flood, mood: '' }).state, 'danger');
  const rain = classify('There is heavy rain outside', 'en');
  assert.equal(responseRequest({ lang: 'en', draft: 'There is heavy rain outside', result: rain, mood: 'panic' }).state, 'panic');
  const zh = responseRequest({ lang: 'vi', draft: '颱風來了', result: rain, mood: '' });
  assert.equal(zh.reportLanguage, 'zh');
  assert.equal(zh.language, 'Vietnamese');
  assert.ok(promptFor(zh), 'the server accepts what the page sends');
});

test('a personal-safety hand-off from Captain Cat chat keeps the police steps', () => {
  const text = "I'm so scare, somebody follow me";
  const handedOver = classify(text, 'en', { personalSafety: true });
  const request = responseRequest({ lang: 'en', draft: text, result: handedOver, mood: '' });
  assert.equal(request.personal, true);
  assert.equal(request.state, 'danger');
  const prompt = promptFor(request)[0];
  assert.match(prompt, /110/, 'the AI sees the police step the page shows');
  assert.equal(responseRequest({ lang: 'en', draft: text, result: classify(text, 'en'), mood: '' }).personal, false);
});

test('the response box is wired into the result and cached offline', async () => {
  const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
  const [app, worker, index] = await Promise.all(['dist/app.mjs', 'dist/sw.js', 'dist/index.html'].map(read));
  assert.match(app, /<section id="cat-response"/);
  assert.match(app, /mountCatResponse\(\$\('#cat-response'\)/);
  assert.match(app, /stopCatResponse\(\);\}/);
  assert.ok(worker.includes("'./cat-response.mjs'"));
  const version = worker.match(/safeready-tw-v(\d+)/)[1];
  assert.ok(index.includes(`app.mjs?v=${version}`) && index.includes(`SafeReady Taiwan · v${version}`));
});
