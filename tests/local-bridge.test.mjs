import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ANSWERS, COPY, EXPLANATIONS, GROUPS, PLACES, REPLIES, SOURCES, findExplanations, translationRequest } from '../dist/local-bridge.mjs';
import { promptFor } from '../assist.mjs';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');

test('every card, reply and answer has Chinese, English and Vietnamese text', () => {
  const cards = GROUPS.flatMap(g => g.cards);
  for (const item of [...cards, ...Object.values(REPLIES), ...Object.values(ANSWERS).flat()]) {
    assert.match(item.zh, /[㐀-鿿]/);
    assert.ok(item.en.trim() && item.vi.trim(), item.zh);
  }
  for (const card of cards) {
    assert.ok(card.py, card.zh);
    assert.ok(card.replies.length >= 2 && card.replies.every(id => REPLIES[id]), card.zh);
  }
  for (const r of Object.values(REPLIES)) if (r.ask) assert.ok(ANSWERS[r.ask]?.length);
  assert.deepEqual(Object.keys(COPY.vi), Object.keys(COPY.en));
});

test('every explanation is complete in both languages and has a source and a place', () => {
  const places = new Set(PLACES.map(p => p.id));
  for (const e of EXPLANATIONS) {
    for (const key of ['means', 'who', 'why', 'act']) assert.ok(e[key].length === 2 && e[key].every(s => s.trim()), `${e.id}.${key}`);
    assert.ok(e.sources.length && e.sources.every(k => SOURCES[k]?.url.startsWith('https://')), e.id);
    assert.ok(e.places.length && e.places.every(p => places.has(p)), e.id);
  }
  for (const p of places) assert.ok(findExplanations('', p).length, p);
});

test('phrases people hear lead to the right explanation', () => {
  for (const [text, id] of [
    ['請立即撤離', 'evacuate'], ['這裡發布土石流紅色警戒', 'debris'], ['溪水變濁了快上來', 'stream'],
    ['颱風警戒區不要去海邊觀浪', 'coast'], ['海嘯警報，往高處跑', 'tsunami'], ['地震後不要搭電梯', 'elevator'],
    ['請留在原地等待救援', 'stayput'], ['請先登記，有沒有護照？', 'register'], ['明天停班停課', 'suspended'],
    ['Who is the village chief?', 'chief'], ['trưởng thôn bảo tôi đi', 'chief'], ['They told me to EVACUATE', 'evacuate']
  ]) assert.equal(findExplanations(text)[0]?.id, id, text);
});

test('a wrong place filter cannot hide a phrase that was heard, and unknown phrases are not guessed', () => {
  assert.equal(findExplanations('海嘯警報', 'mountain')[0].id, 'tsunami');
  assert.deepEqual(findExplanations('請問您吃飽了嗎'), []);
  assert.deepEqual(findExplanations('We drink upstreamish lifting'), []);
});

test('translation sends only the sentence and is accepted by the existing assist endpoint', () => {
  const request = translationRequest('  Where is my sister?  ', '繁體中文', 'groq');
  assert.deepEqual(Object.keys(request).sort(), ['language', 'mode', 'provider', 'text']);
  assert.equal(promptFor(request)[1], 'Where is my sister?');
  assert.ok(promptFor(translationRequest('請跟我來', 'Tiếng Việt', 'local')));
  assert.equal(translationRequest('a'.repeat(900), 'English', 'groq').text.length, 500);
});

test('the page is routed, linked from the help page and saved for offline use', async () => {
  const [app, worker, index] = await Promise.all([read('dist/app.mjs'), read('dist/sw.js'), read('dist/index.html')]);
  assert.match(app, /routes = \[[^\]]*'bridge'/);
  assert.match(app, /page==='bridge'\)\{dispose=mountLocalBridge/);
  assert.match(app, /resource\('bridge'/);
  assert.match(worker, /'\.\/local-bridge\.mjs'/);
  const version = worker.match(/app\.mjs\?v=(\d+)/)[1];
  assert.ok(index.includes(`app.mjs?v=${version}`), 'index.html and sw.js must use the same version');
});
