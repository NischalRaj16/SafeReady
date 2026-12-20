import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { happeningNow, understand, detectMood, recommend, tipsFor, personalSafety, displayName, guessType, guideInput, recommendFood, foodKindOf, buildChatPlan } from '../dist/captain-chat.mjs';
import { distanceKm } from '../dist/geo.mjs';

test('a request with several activities becomes a day plan, in order, each stop near the last', () => {
  const J = f => JSON.parse(readFileSync(new URL('../dist/assets/' + f, import.meta.url), 'utf8'));
  const data = { rows: J('attractions-official.json').rows, picks: J('attractions.json').places, restaurants: J('restaurants-official.json').rows, michelin: J('michelin-picks.json').picks };
  const from = { lat: 25.04, lon: 121.53 };

  const steak = understand('Design a schedule to go to beach and eat beefsteak later');
  assert.equal(steak.plan, true);
  assert.deepEqual(steak.order, ['beach', 'food']);
  assert.deepEqual(steak.foodKinds, ['international'], '"beefsteak" is western food; "design" is not an art request');
  const day = buildChatPlan({ ...data, request: steak, from });
  assert.deepEqual(day.map(s => [s.slot, s.topic]), [['afternoon', 'beach'], ['evening', 'food']]);
  const [beach, dinner] = day.map(s => s.result);
  const at = r => r.kind === 'pick' ? [r.pick.lat, r.pick.lon] : [r.row[4], r.row[5]];
  assert.equal(dinner.kind, 'restaurant');
  assert.ok(distanceKm(...at(beach), ...at(dinner)) <= 8, 'dinner is close to the beach');

  assert.deepEqual(understand('eat seafood then go to the beach').order, ['food', 'beach']);
  const zh = buildChatPlan({ ...data, request: understand('安排一天：早上爬山，下午泡溫泉，晚上逛夜市'), from });
  assert.deepEqual(zh.map(s => [s.slot, s.topic]), [['morning', 'hiking'], ['afternoon', 'hotspring'], ['evening', 'nightmarket']]);
  assert.deepEqual(understand('night market then hot spring').order, ['nightmarket', 'hotspring']);
  assert.equal(buildChatPlan({ ...data, request: understand('night market then hot spring'), from }).at(-1).topic, 'nightmarket', 'a night market goes last');
  assert.equal(understand('I want to go to the beach').plan, false, 'one activity is a normal question');
  assert.equal(understand('lên lịch đi biển rồi ăn hải sản').plan, true);
});

test('every example chip is understood, and food has its own chips', async () => {
  const { chatText } = await import('../dist/captain-chat.mjs');
  for (const lang of ['en', 'vi', 'zh']) {
    for (const chip of chatText(lang).examples) assert.ok((understand(chip).topics.length || understand(chip).mood) && !understand(chip).danger, `${lang}: ${chip}`);
    if (lang !== 'en') assert.ok(chatText(lang).examples.filter(chip => understand(chip).topics.includes('food')).length >= 2, lang);
  }
});
import { classify } from '../dist/engine.mjs';
import { readFileSync } from 'node:fs';

test('places are named in the reader’s language, with the Chinese name kept to show locals', () => {
  const official = JSON.parse(readFileSync(new URL('../dist/assets/attractions-official.json', import.meta.url), 'utf8'));
  assert.ok(official.rows.filter(r => r[10]).length > 300, 'official English names from New Taipei and Taoyuan');
  const withEn = official.rows.find(r => r[1] === '黑松飲料博物館');
  assert.equal(displayName({ kind: 'official', row: withEn }, 'museum', 'en').title, 'Hey Song Beverage Museum');
  const beach = ['x', '白沙灣海水浴場', '新北市', '石門區', 25.28, 121.51, 'outdoor', 'day', '', '', ''];
  assert.deepEqual(displayName({ kind: 'official', row: beach, topic: 'beach' }, 'beach', 'vi'), { title: '🏖️ Bãi biển · Tân Bắc', zh: '白沙灣海水浴場', area: '', translated: true });
  assert.equal(displayName({ kind: 'official', row: beach, topic: 'beach' }, 'beach', 'zh').title, '白沙灣海水浴場');
  assert.equal(guessType('士林夜市', 'en'), '🏮 Night market');
  const romanized = official.rows.find(r => r[1] === '大武崙沙灘');
  assert.equal(romanized[11], 'Dawulun Beach');
  assert.deepEqual(displayName({ kind: 'official', row: romanized, topic: 'beach' }, 'beach', 'vi'),
    { title: 'Dawulun Beach', zh: '大武崙沙灘', area: '🏖️ Bãi biển · Cơ Long', translated: true });
  assert.ok(official.rows.filter(r => r[10] || r[11]).length > official.rows.length * 0.95, 'almost every place has a Latin name');
  assert.equal(guessType('信義商圈', 'vi'), '🛍️ Khu mua sắm');
  assert.equal(guessType('彩虹起跑線', 'en'), '📍 Attraction');
  const beaches = recommend({ rows: official.rows, request: understand('beach in New Taipei'), from: { lat: 25.03, lon: 121.56 } });
  assert.ok(!beaches.some(b => /砲|炮/.test(b.name)), 'a fort is not a beach');
  for (const [i, a] of beaches.entries()) for (const b of beaches.slice(i + 1))
    assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) > 0.005, `${a.name} and ${b.name} are the same spot`);
});

test('food requests find MICHELIN picks in Taipei and official restaurants elsewhere', () => {
  const restaurants = JSON.parse(readFileSync(new URL('../dist/assets/restaurants-official.json', import.meta.url), 'utf8'));
  const michelin = JSON.parse(readFileSync(new URL('../dist/assets/michelin-picks.json', import.meta.url), 'utf8'));
  assert.ok(restaurants.rows.length > 3000);
  assert.ok(michelin.picks.length >= 200);
  assert.equal(new Set(michelin.picks.map(p => p.url)).size, michelin.picks.length, 'no duplicates');
  assert.ok(michelin.picks.every(p => p.url.startsWith('https://guide.michelin.com/tw/en/') && ['bib', '1star', '2star', '3star'].includes(p.award) &&
    ['臺北市', '新北市', '臺中市', '臺南市', '高雄市', '新竹市', '新竹縣'].includes(p.city) && p.food.length && p.name && !('about' in p)));

  const vegan = understand('Tôi muốn ăn chay ở Đài Bắc');
  assert.deepEqual([vegan.topics, vegan.foodKinds, vegan.place], [['food'], ['vegetarian'], '臺北市']);
  const taipei = recommendFood({ restaurants: restaurants.rows, michelin: michelin.picks, request: vegan, from: { lat: 25.04, lon: 121.53 } });
  assert.ok(taipei.length && taipei.every(r => r.kind === 'michelin' ? r.pick.food.includes('vegetarian') : /素|蔬/.test(r.row[1]) || r.row[6].includes(201)));
  assert.equal(taipei[0].kind, 'michelin');

  const stars = recommendFood({ restaurants: restaurants.rows, michelin: michelin.picks, request: understand('Michelin street food in Taipei'), from: { lat: 25.04, lon: 121.53 } });
  assert.ok(stars.length >= 3 && stars.every(r => r.kind === 'michelin' && r.pick.food.includes('snacks')));

  const taichung = recommendFood({ restaurants: restaurants.rows, michelin: michelin.picks, request: understand('beef noodles in Taichung'), from: { lat: 25.04, lon: 121.53 } });
  assert.equal(taichung[0].pick?.name, 'Ke Kou Beef Noodles', 'the Taichung Bib Gourmand beef noodle shop comes first');
  const local = taichung.filter(r => r.kind === 'restaurant');
  assert.ok(local.length && local.every(r => r.row[2] === '臺中市' && foodKindOf(r.row) === 'beefnoodle'));
  assert.ok(local.every(r => r.km < 40), 'distances are measured inside Taichung, not from Taipei');

  const fine = recommendFood({ restaurants: restaurants.rows, michelin: michelin.picks, request: understand('Michelin star restaurant in Taipei'), from: { lat: 25.04, lon: 121.53 } });
  assert.deepEqual(fine.slice(0, 2).map(r => r.pick.award), ['3star', '3star'], 'stars only when asked, best first');
  assert.ok(recommendFood({ restaurants: restaurants.rows, michelin: michelin.picks, request: understand('what to eat in Tainan'), from: { lat: 25.04, lon: 121.53 } })
    .filter(r => r.kind === 'michelin').every(r => r.pick.award === 'bib' && r.pick.city === '臺南市'));
  const tainanAll = recommendFood({ restaurants: restaurants.rows, michelin: michelin.picks, request: understand('what to eat in Tainan'), from: { lat: 25.04, lon: 121.53 }, limit: 30 });
  assert.ok(!tainanAll.some(r => r.kind === 'restaurant' && /公司/.test(r.row[1])), 'companies are not suggested as places to eat');
  assert.ok(!understand('sao vậy, ăn gì ngon').starred, 'Vietnamese "sao" (why) is not a star');
  const anyTaipei = recommendFood({ restaurants: restaurants.rows, michelin: michelin.picks, request: understand('what to eat in Taipei'), from: { lat: 25.04, lon: 121.53 } });
  assert.equal(anyTaipei.length, 5);
  assert.deepEqual(recommendFood({ restaurants: restaurants.rows, michelin: michelin.picks, request: understand('michelin in Penghu'), from: { lat: 25.04, lon: 121.53 } }), []);
  assert.deepEqual(understand('mình muốn đi biển').foodKinds, [], '"mình" is not noodles');
  assert.deepEqual(understand('chạy bộ ở công viên').foodKinds, [], '"chạy" is not vegetarian');
});

test('anything that is not "feeling good" goes to I need help; ordinary requests stay', () => {
  for (const message of ['help', 'I need help', 'I am lost', 'I feel sick', 'call the police', 'I lost my passport', 'I am lost on the hiking trail',
    'giúp tôi với', 'tôi bị lạc rồi', 'tôi đau quá', 'tôi sợ quá', 'tôi bị mất hộ chiếu', 'có cháy', 'gọi cảnh sát', 'tôi bị ốm', 'tôi chóng mặt',
    '救命', '我迷路了', '我不舒服', '護照不見了'])
    assert.ok(understand(message).danger, message);
  for (const message of ['I want to go to the beach', 'giúp tôi tìm quán ăn', 'help me find a night market', 'chạy bộ ở công viên', 'ăn lẩu ở Đài Bắc',
    'món sốt cà chua', 'fireworks show', 'hoàng hôn ở biển', 'khói sương núi', 'Đài Bắc có gì vui', '幫我找夜市'])
    assert.ok(!understand(message).danger && !understand(message).personal, message);
});

test('a Vietnamese emergency handed to the field guide is understood there', () => {
  assert.ok(classify(guideInput('tôi bị thương, chảy máu nhiều'), 'vi').hazards.length > 0);
  assert.ok(classify(guideInput('động đất mạnh quá'), 'vi').hazards.includes('earthquake'));
  assert.equal(guideInput('I fell and hurt my leg'), 'I fell and hurt my leg');
});
import { promptFor, conciergeReplyOk, parseUnderstanding } from '../assist.mjs';
import { server } from '../server.mjs';

test('being followed, harassed or robbed is a personal-safety case, not a travel request', () => {
  for (const message of ['I think somebody follow me', 'someone is following me', 'a man keeps staring and is behind me', 'I got robbed',
    'tôi nghĩ có người đang theo dõi tôi', 'co nguoi di theo toi', 'tôi bị quấy rối', 'tôi bị cướp', '有人跟蹤我', '我被騷擾了']) {
    const r = understand(message);
    assert.ok(r.personal, message);
    assert.deepEqual(r.topics, [], message);
  }
  for (const message of ['I want to follow the coastal trail', 'theo dõi thời tiết', 'beach near Taipei', 'follow the river to the waterfall'])
    assert.equal(personalSafety(message), false, message);
  assert.ok(understand('someone is following me on the beach').personal);
});

test('the AI reading of a message keeps only allowed values', () => {
  assert.deepEqual(parseUnderstanding('```json\n{"safety":"none","topics":["beach","flying"],"place":"臺北市","reply":""}\n```'),
    { safety: 'none', topics: ['beach'], place: '臺北市', reply: '' });
  assert.deepEqual(parseUnderstanding('{"safety":"personal","topics":["beach"],"place":"Mars","reply":"hi"}'),
    { safety: 'personal', topics: [], place: null, reply: '' });
  assert.equal(parseUnderstanding('{"safety":"maybe","topics":[]}'), null);
  assert.equal(parseUnderstanding('no json here'), null);
  assert.equal(parseUnderstanding('{"safety":"none","topics":[],"place":null,"reply":"Open until 10pm!"}').reply, '');
  const prompt = promptFor({ mode: 'understand', language: 'English', text: 'I think somebody follow me' });
  assert.match(prompt[0], /current threat involving someone else/);
  assert.equal(prompt[1], 'I think somebody follow me');
});

test('the server returns the AI reading through /api/assist', async () => {
  const realFetch = globalThis.fetch, previous = process.env.SAFEREADY_OLLAMA_MODEL;
  process.env.SAFEREADY_OLLAMA_MODEL = 'test-model';
  globalThis.fetch = async (url, options) => String(url).startsWith('http://127.0.0.1:11434')
    ? new Response(JSON.stringify({ message: { content: '{"safety":"personal","topics":[],"place":null,"reply":""}' } }))
    : realFetch(url, options);
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  try {
    const response = await realFetch(`http://127.0.0.1:${server.address().port}/api/assist`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'understand', provider: 'local', language: 'English', text: 'there is a guy behind me since the station' }) });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).understanding.safety, 'personal');
  } finally {
    globalThis.fetch = realFetch;
    if (previous === undefined) delete process.env.SAFEREADY_OLLAMA_MODEL; else process.env.SAFEREADY_OLLAMA_MODEL = previous;
    await new Promise(resolve => server.close(resolve));
  }
});

test('Gemini writes the day plan through the server; the key stays on the server and CGU Cloud is gone', async () => {
  const realFetch = globalThis.fetch, previous = process.env.GEMINI_API_KEY;
  const seen = [];
  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith('https://generativelanguage.googleapis.com/')) {
      seen.push({ url: String(url), headers: options.headers, body: JSON.parse(options.body) });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Afternoon 13:30: enjoy Dawulun Beach in Keelung. Evening 18:00: dinner at Bambino nearby. Rain chance is 80%, so check the forecast first.' }] } }] }));
    }
    return realFetch(url, options);
  };
  const plan = { mode: 'plan', provider: 'gemini', language: 'English', text: 'beach then steak',
    stops: [{ time: 'Afternoon 13:30', name: 'Dawulun Beach', type: 'Beach', area: 'Keelung' }, { time: 'Evening 18:00', name: 'Bambino', type: 'Place to eat', area: 'Keelung' }],
    weather: 'rain chance 80%, 19 to 21 °C', tips: [] };
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const post = body => realFetch(`http://127.0.0.1:${server.address().port}/api/assist`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  try {
    delete process.env.GEMINI_API_KEY;
    assert.equal((await post(plan)).status, 503, 'no key, no call');
    process.env.GEMINI_API_KEY = 'test-key';
    const response = await post(plan);
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.provider, 'Gemini');
    assert.match(data.text, /Dawulun Beach/);
    assert.equal(seen[0].headers['x-goog-api-key'], 'test-key');
    assert.ok(!JSON.stringify(seen[0].body).includes('test-key'), 'the key is a header, never in the text');
    assert.match(seen[0].body.systemInstruction.parts[0].text, /Never add places/);
    assert.equal((await post({ ...plan, provider: 'cgu' })).status, 400);
  } finally {
    globalThis.fetch = realFetch;
    if (previous === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = previous;
    await new Promise(resolve => server.close(resolve));
  }
  assert.equal(promptFor({ ...plan, stops: [] }), null);
  assert.ok(!conciergeReplyOk('Afternoon 13:30 at Dawulun Beach, then dinner at 7 pm at Bambino.', plan), 'invented times are rejected');
});

test('Groq and Mem0 integrate through /api/assist without leaking keys or calling Mem0 in local mode', async () => {
  const realFetch = globalThis.fetch;
  const prevGroq = process.env.GROQ_API_KEY, prevMem0 = process.env.MEM0_API_KEY, prevOllama = process.env.SAFEREADY_OLLAMA_MODEL;
  const seen = { groq: [], memSearch: [], memAdd: [] };
  globalThis.fetch = async (url, options) => {
    const u = String(url);
    if (u.startsWith('https://api.groq.com/')) {
      seen.groq.push({ headers: options.headers, body: JSON.parse(options.body) });
      return new Response(JSON.stringify({ choices: [{ message: { content: 'Afternoon 13:30: Dawulun Beach is great for a relaxing walk. Evening 18:00: Bambino is nearby for dinner.' } }] }));
    }
    if (u.startsWith('https://api.mem0.ai/v2/memories/search')) {
      seen.memSearch.push({ headers: options.headers, body: JSON.parse(options.body) });
      return new Response(JSON.stringify([{ memory: 'Prefers quiet coastal walks' }]));
    }
    if (u.startsWith('https://api.mem0.ai/v1/memories/')) {
      seen.memAdd.push({ headers: options.headers, body: JSON.parse(options.body) });
      return new Response(JSON.stringify({ memory_id: 'm1' }));
    }
    if (u.startsWith('http://127.0.0.1:11434')) {
      return new Response(JSON.stringify({ message: { content: '{"safety":"none","topics":["beach"],"place":null,"reply":""}' } }));
    }
    return realFetch(url, options);
  };
  const plan = { mode: 'plan', provider: 'groq', userId: 'test-user-1', language: 'English', text: 'beach then dinner',
    stops: [{ time: 'Afternoon 13:30', name: 'Dawulun Beach', type: 'Beach', area: 'Keelung' }, { time: 'Evening 18:00', name: 'Bambino', type: 'Place to eat', area: 'Keelung' }],
    weather: 'clear, 22 to 26 °C', tips: [] };
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const post = body => realFetch(`http://127.0.0.1:${server.address().port}/api/assist`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  try {
    delete process.env.GROQ_API_KEY;
    assert.equal((await post(plan)).status, 503, 'no Groq key, no call');
    process.env.GROQ_API_KEY = 'gsk_test_key';
    process.env.MEM0_API_KEY = 'm0_test_key';
    const res = await post(plan);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.provider, 'Groq');
    assert.match(data.text, /Dawulun Beach/);
    assert.equal(seen.groq[0].headers.Authorization, 'Bearer gsk_test_key');
    assert.match(seen.groq[0].body.messages[0].content, /Prefers quiet coastal walks/);
    assert.equal(seen.memSearch[0].headers.Authorization, 'Token m0_test_key');
    assert.equal(seen.memSearch[0].body.filters.user_id, 'test-user-1');
    await new Promise(r => setTimeout(r, 20));
    assert.equal(seen.memAdd.length, 1);
    assert.equal(seen.memAdd[0].body.user_id, 'test-user-1');
    // Local Ollama mode must never send user text to Mem0
    process.env.SAFEREADY_OLLAMA_MODEL = 'test-model';
    const localRes = await post({ mode: 'understand', provider: 'local', userId: 'test-user-1', language: 'English', text: 'beach' });
    assert.equal(localRes.status, 200);
    assert.equal(seen.memSearch.length, 1);
    // Server enforces English even if a non-English language is requested
    const forcedRes = await post({ ...plan, language: '繁體中文' });
    assert.equal(forcedRes.status, 200);
    assert.match(seen.groq[1].body.messages[0].content, /Reply in English/);
    // Wellbeing text stays out of Mem0 and crisis uses reviewed local guidance.
    const mhRes = await post({ mode: 'mental_health', provider: 'groq', userId: 'test-user-1', mood: 'anxiety', language: 'English', text: 'I feel really anxious about tomorrow' });
    assert.equal(mhRes.status, 200);
    assert.equal((await mhRes.json()).provider, 'Groq');
    const crisisRes = await post({ mode: 'mental_health', provider: 'groq', userId: 'test-user-1', mood: 'crisis', language: 'English', text: 'I want to end my life' });
    assert.equal(crisisRes.status, 200);
    assert.equal((await crisisRes.json()).provider, 'Local Guide');
    assert.equal(seen.memSearch.length, 2, 'wellbeing and crisis do not query Mem0');
    assert.equal(seen.groq.length, 3, 'crisis does not call Groq');
  } finally {
    globalThis.fetch = realFetch;
    if (prevGroq === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = prevGroq;
    if (prevMem0 === undefined) delete process.env.MEM0_API_KEY; else process.env.MEM0_API_KEY = prevMem0;
    if (prevOllama === undefined) delete process.env.SAFEREADY_OLLAMA_MODEL; else process.env.SAFEREADY_OLLAMA_MODEL = prevOllama;
    await new Promise(resolve => server.close(resolve));
  }
});

test('mental health states are detected and routed to calming prompts instead of emergency redirects', () => {
  for (const [msg, expected] of [
    ['I am having a panic attack', 'panic'],
    ['I am scared', 'anxiety'],
    ['I feel so anxious and worried', 'anxiety'],
    ['I am angry and frustrated right now', 'anger'],
    ['I am completely stressed and overwhelmed', 'stress'],
    ['I feel depressed and sad today', 'sadness'],
    ['I want to kill myself', 'crisis']
  ]) {
    assert.equal(detectMood(msg), expected, msg);
    const r = understand(msg);
    assert.equal(r.mood, expected, msg);
    assert.equal(r.danger, false, `${msg} should not redirect away as physical danger`);
  }
  const anxietyPrompt = promptFor({ mode: 'mental_health', mood: 'anxiety', language: 'English', text: 'I feel anxious' });
  assert.match(anxietyPrompt[0], /suggested mood \(anxiety\) is uncertain/);
  const crisisPrompt = promptFor({ mode: 'mental_health', mood: 'crisis', language: 'English', text: 'I want to die' });
  assert.match(crisisPrompt[1], /1925/);
  assert.match(crisisPrompt[1], /119/);
});

test('/api/transcribe uses Groq whisper-large-v3-turbo when GROQ_API_KEY is configured', async () => {
  const realFetch = globalThis.fetch;
  const prevGroq = process.env.GROQ_API_KEY, prevModel = process.env.GROQ_WHISPER_MODEL;
  let seenAuth = '', seenModel = '';
  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith('https://api.groq.com/openai/v1/audio/transcriptions')) {
      seenAuth = options.headers.Authorization;
      seenModel = options.body.get('model');
      return new Response(JSON.stringify({ text: 'I feel anxious today' }));
    }
    return realFetch(url, options);
  };
  process.env.GROQ_API_KEY = 'gsk_test_whisper';
  delete process.env.GROQ_WHISPER_MODEL;
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  try {
    const res = await realFetch(`http://127.0.0.1:${server.address().port}/api/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/webm', 'x-speech-lang': 'en' },
      body: Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3, 4])
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.text, 'I feel anxious today');
    assert.equal(data.model, 'whisper-large-v3-turbo');
    assert.equal(data.provider, 'groq-whisper');
    assert.equal(seenAuth, 'Bearer gsk_test_whisper');
    assert.equal(seenModel, 'whisper-large-v3-turbo');
  } finally {
    globalThis.fetch = realFetch;
    if (prevGroq === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = prevGroq;
    if (prevModel === undefined) delete process.env.GROQ_WHISPER_MODEL; else process.env.GROQ_WHISPER_MODEL = prevModel;
    await new Promise(resolve => server.close(resolve));
  }
});

test('a day plan keeps the times of day asked for, and food stays close to the stop before it', () => {
  assert.deepEqual(understand('Sáng đi bảo tàng, chiều ăn món Thái').times, { museum: 'morning', food: 'afternoon' });
  assert.deepEqual(understand('tối ăn lẩu, chiều đi chùa').times, { food: 'evening', temple: 'afternoon' });
  assert.deepEqual(understand('早上去博物館，下午吃泰式料理').times, { museum: 'morning', food: 'afternoon' });
  assert.deepEqual(understand('tôi muốn đi biển rồi ăn bít tết').times, {}, '"tôi" (I) is not "tối" (evening)');
  const J = f => JSON.parse(readFileSync(new URL('../dist/assets/' + f, import.meta.url), 'utf8'));
  const data = { rows: J('attractions-official.json').rows, picks: J('attractions.json').places, restaurants: J('restaurants-official.json').rows, michelin: J('michelin-picks.json').picks };
  const from = { lat: 25.04, lon: 121.53 };
  const swapped = buildChatPlan({ ...data, request: understand('tối ăn lẩu, chiều đi chùa'), from });
  assert.deepEqual(swapped.map(s => [s.slot, s.topic]), [['afternoon', 'temple'], ['evening', 'food']], 'visited in time order');
  for (const at of [from, { lat: 25.0330, lon: 121.5340 }]) {  // near Taipei Grand Mosque
    const temples = recommend({ rows: data.rows, picks: data.picks, request: understand('chiều đi chùa'), from: at, limit: 6 });
    assert.ok(temples.length && temples.every(r => !/清真/.test(r.name || r.pick?.name?.[1] || '')), 'a mosque is not a temple');
  }
  const thai = buildChatPlan({ ...data, request: understand('Sáng đi bảo tàng, chiều ăn món Thái'), from });
  assert.deepEqual(thai.map(s => s.slot), ['morning', 'afternoon']);
  const [stop, food] = thai.map(s => s.result);
  if (food.kind === 'restaurant') assert.ok(distanceKm(stop.pick?.lat ?? stop.row[4], stop.pick?.lon ?? stop.row[5], food.row[4], food.row[5]) <= 10);
  const market = buildChatPlan({ ...data, request: understand('museum in the morning, then hiking, dinner at a night market'), from });
  assert.deepEqual(market.map(s => s.topic), ['museum', 'hiking', 'nightmarket'], 'the night market is the dinner');
});

test('honest food answers: Southeast Asian food, cuisines without a list, and a missing kind near a stop', () => {
  assert.deepEqual(understand('I want to go to beach and eat Indonesian food').foodKinds, ['southeast']);
  assert.equal(understand('Mexican food in Taipei').unknownFood, 'mexican');
  assert.equal(understand('good food near me').unknownFood, null);
  const J = f => JSON.parse(readFileSync(new URL('../dist/assets/' + f, import.meta.url), 'utf8'));
  const day = buildChatPlan({ rows: J('attractions-official.json').rows, picks: J('attractions.json').places, restaurants: J('restaurants-official.json').rows,
    michelin: J('michelin-picks.json').picks, request: understand('I want to go to beach and eat Indonesian food'), from: { lat: 25.04, lon: 121.53 } });
  const food = day.find(s => s.topic === 'food');
  assert.ok(food, 'there is still a place to eat');
  assert.ok(food.fallback || foodKindOf(food.result.row) === 'southeast', 'either a Southeast Asian place, or marked as a replacement');
});

const official = JSON.parse(await readFile(new URL('../dist/assets/attractions-official.json', import.meta.url)));
const picks =JSON.parse(await readFile(new URL('../dist/assets/attractions.json', import.meta.url))).places;
const taipei = { lat: 25.0375, lon: 121.5637 };

test('understands the same wish in Vietnamese, English and Chinese', () => {
  for (const message of ['Tôi muốn đi biển', 'toi muon di bien', 'I want to go to the beach', '我想去海邊'])
    assert.deepEqual(understand(message).topics, ['beach'], message);
  assert.deepEqual(understand('Chợ đêm cho tối nay').topics, ['nightmarket']);
  assert.deepEqual(understand('Something indoors, it’s raining').topics, ['indoor']);
  assert.equal(understand('beach in New Taipei').place, '新北市');
  assert.equal(understand('night market in Taipei').place, '臺北市');
  assert.equal(understand('đi biển ở Kenting').place, '屏東縣');
  assert.ok(recommend({ rows: official.rows, picks, request: understand('Sun Moon Lake'), from: taipei }).every(r => r.km < 10));
  assert.deepEqual(understand('hello there').topics, []);
  for (const message of ['what is good to eat here?', 'ăn gì ngon ở đây', 'an gi ngon', '這裡有什麼好吃的']) assert.deepEqual(understand(message).topics, ['food'], message);
  assert.deepEqual(understand('Văn hóa và nghệ thuật').topics, ['art']);
});

test('travel requests are not mistaken for emergencies, but distress is', () => {
  for (const message of ['I want to go to the beach', 'tôi muốn đi biển', 'nghiên cứu bảo tàng', 'easy hiking trail'])
    assert.equal(understand(message).danger, false, message);
  for (const message of ['help I am lost on the mountain', 'I fell on the trail and hurt my leg', 'cứu tôi với, tôi bị thương', '我在山上迷路了'])
    assert.equal(understand(message).danger, true, message);
});

test('beach requests return real beaches, best matches first', () => {
  const found = recommend({ rows: official.rows, picks, request: understand('I want to go to the beach'), from: taipei });
  assert.equal(found.length, 5);
  // 灣 (bay) must not match because of 臺灣 (Taiwan) in names such as 臺灣股票博物館.
  assert.ok(found.every(r => /海水浴場|海灘|沙灘|海岸|海濱|灣|海邊/.test(r.name.replace(/[臺台]灣/g, ''))), found.map(r => r.name).join());
  for (const message of ['beach in Kenting', 'đi biển ở Kenting']) {
    const kenting = recommend({ rows: official.rows, picks, request: understand(message), from: taipei });
    // The official list has almost no Kenting records, so nothing far away may be offered instead.
    assert.ok(kenting.every(r => r.row[2] === '屏東縣' && r.km <= 35 && !r.name.includes('排灣')), kenting.map(r => r.name + r.km).join());
  }
});

test('night markets near Taipei include Captain Cat picks with English names', () => {
  const found = recommend({ rows: official.rows, picks, request: understand('night market'), from: taipei });
  assert.ok(found.some(r => r.kind === 'pick' && r.pick.name[0] === 'Shilin Night Market'));
  assert.ok(found.every(r => r.name.includes('夜市')));
  const indoor = recommend({ rows: official.rows, picks, request: understand('indoor please, it is raining'), from: taipei });
  assert.ok(indoor.every(r => r.kind === 'pick' ? r.pick.kind === 'indoor' : r.row[6] === 'indoor'));
});

test('beach tips depend on season and wind', () => {
  const beach = understand('beach');
  assert.match(tipsFor(beach, null, 'en', 12).join(' '), /don’t swim/);
  assert.match(tipsFor(beach, null, 'en', 7).join(' '), /lifeguards/);
  assert.match(tipsFor(beach, { code: 1, rain: 0, wind: 45, max: 25 }, 'vi', 7).join(' '), /gió mạnh/);
  assert.match(tipsFor(beach, { code: 95, rain: 90, wind: 10, max: 25 }, 'en', 7)[0], /Thunderstorms/);
});

test('the AI concierge prompt is bounded and invented facts are rejected', () => {
  const input = { mode: 'concierge', language: 'English', text: 'I want to go to the beach',
    places: [{ name: '白沙灣海水浴場', area: '新北市石門區', km: 32 }], tips: ['Only swim at beaches with lifeguards.'] };
  const prompt = promptFor(input);
  assert.match(prompt[0], /only places from the JSON list/);
  assert.equal(JSON.parse(prompt[1]).places[0].km, 32);
  assert.equal(promptFor({ ...input, places: [] }), null);
  assert.equal(promptFor({ ...input, text: 'x'.repeat(501) }), null);
  assert.ok(conciergeReplyOk('Meow! Try 白沙灣海水浴場, about 32 km away. Only swim where lifeguards are on duty.', input));
  assert.ok(!conciergeReplyOk('Meow! Try 福隆海水浴場, about 32 km away.', input), 'unknown place');
  assert.ok(!conciergeReplyOk('Meow! 白沙灣海水浴場 is open until 18:00 and costs 100 NTD.', input), 'invented numbers');
});

test('transit and directions questions route to transit/general mode instead of nearby trail cards', () => {
  const r = understand('How to travel to Elephant Mountain Trail? From Chang Gung University');
  assert.deepEqual(r.topics, []);
  assert.equal(r.plan, false);
  assert.deepEqual(r.transit, { origin: 'Chang Gung University', destination: 'Elephant Mountain Trail' });
  const gp = promptFor({ mode: 'general', language: 'English', text: 'How to travel to Elephant Mountain Trail? From Chang Gung University' });
  assert.match(gp[0], /say when you lack the necessary data/);
});

test('weather queries carry an explicit day independently of the Explore selection', () => {
  assert.equal(understand('What is the weather today?').weather, true);
  assert.equal(understand('What is the weather in Kaohsiung tomorrow?').weatherDay, 1);
  assert.equal(understand('Weather the day after tomorrow').weatherDay, 2);
});

test('the Japanese food request respects the seafood exclusion and keeps both constraints', () => {
  const request = understand('Japenese food not seafood');
  assert.deepEqual(request.foodKinds, ['japanese']);
  assert.deepEqual(request.excludedFoodKinds, ['seafood']);
  const sushi = ['1', '老賊壽司', '桃園市', '', 25.03, 121.55, [99]];
  assert.deepEqual(recommendFood({ restaurants: [sushi], request, from: taipei }), []);
  assert.equal(understand('can you find outside the list').outsideList, true);
});

// --- Pre-demo fixes: honest status, one question at a time, no permanent typing dots ---

const chatSource = () => readFile(new URL('../dist/captain-chat.mjs', import.meta.url), 'utf8');

test('the chat status is never a fixed "Online": it follows the chosen brain and the network', async () => {
  const source = await chatSource();
  assert.ok(!/>\s*Online · Mental health/.test(source), 'the hardcoded badge is gone');
  assert.match(source, /const showStatus = \(\) => \{/, 'the badge is rendered from state');
  assert.match(source, /brain === 'basic' \|\| !navigator\.onLine/, 'saved guidance covers both the offline brain and a dropped network');
  assert.match(source, /addEventListener\('offline', showStatus\)/, 'and it follows the network as it changes');
  for (const label of [/savedMode: 'Offline · Saved guidance'/, /basic: 'Offline · Saved guidance'/]) {
    assert.match(source, label, 'the offline mode is named by what it answers from, not "keywords"');
  }
  assert.ok(/removeEventListener\('online', showStatus\)/.test(source), 'and the listeners are released on unmount');
});

test('one question at a time, and no question can end in typing dots that never resolve', async () => {
  const source = await chatSource();
  assert.match(source, /if \(busy \|\| !message\) return;/, 'a second question cannot start beside the first');
  assert.match(source, /host\.querySelectorAll\('\.chat-send, \.chat-mic'\)/, 'and the controls say so while one is running');
  // Both entry points must go through the guard: the form and the suggestion chips.
  assert.ok(!/[^a-zA-Z]answer\(chip\./.test(source), 'chips are guarded too, so repeat taps cannot fan out');
  assert.match(source, /input\.value = ''; ask\(message\);/, 'the form submits through the guard');
  // The finally block is the backstop: whatever threw, the dots are replaced.
  const finallyBlock = source.match(/\} finally \{\n\s*\/\/ Whatever happened[\s\S]*?\n\s*\}/);
  assert.ok(finallyBlock, 'there is a finally that always runs');
  assert.match(finallyBlock[0], /chat-thinking/, 'and it checks for dots still showing');
  assert.match(finallyBlock[0], /retryCard/, 'replacing them with something the person can act on');
});

test('every network wait has a deadline, so nothing can hang on a sleeping server', async () => {
  const source = await chatSource();
  assert.match(source, /AbortSignal\.any\(\[abort\.signal, AbortSignal\.timeout\(ms\)\]\)/, 'requests carry a timeout alongside the mount abort');
  assert.match(source, /withinTime\(Promise\.all\(/, 'and the large saved place lists are bounded too');
  // Every call to the assist endpoint must carry a deadline, not just the mount abort:
  // the mount abort only fires on unmount, so on its own it never ends a stalled request.
  const assistCalls = [...source.matchAll(/fetch\('\/api\/assist',[^\n]*/g)];
  assert.ok(assistCalls.length >= 6, `expected the assist calls to be found, saw ${assistCalls.length}`);
  for (const [call] of assistCalls) {
    assert.match(call, /signal: deadline\(/, `an assist call still waits forever: ${call.slice(0, 90)}`);
  }
  assert.match(source, /retryCard\(t\.slow, message\)/, 'a timeout offers the same question again rather than a dead end');
});

// The day plan threw a ReferenceError on its first stop, which rejected out of answer()
// and left the typing dots up: the reported hang, and nothing to do with any AI provider.
test('a map link can be built for a plan stop, and honours the travel mode asked for', async () => {
  const source = await chatSource();
  const directions = source.match(/^const directions = .*$/m)[0];
  assert.match(directions, /\(lat, lon, mode = 'transit'\)/, 'the travel mode is a parameter, not a free variable');
  assert.ok(!/const directions = \(lat, lon\) =>/.test(source), 'the version that read an undefined mode is gone');

  const directionsTo = source.match(/^const directionsTo = .*$/m)[0];
  assert.match(directionsTo, /travelmode=\$\{mode\}/, 'and a requested mode is used rather than silently replaced with transit');
  assert.ok(!/travelmode=transit`/.test(directionsTo), 'no hardcoded transit behind a mode parameter');

  // Prove it by running the real plan builder over the real data: every stop must yield a link.
  const { readFileSync } = await import('node:fs');
  const J = f => JSON.parse(readFileSync(new URL('../dist/assets/' + f, import.meta.url), 'utf8'));
  const request = understand('I want to go hiking and then eat Japanese food');
  assert.equal(request.plan, true, 'the reported sentence is a plan request');
  const built = buildChatPlan({ rows: J('attractions-official.json').rows, picks: J('attractions.json').places,
    restaurants: J('restaurants-official.json').rows, michelin: J('michelin-picks.json').picks,
    request, from: { lat: 25.04, lon: 121.53 } });
  assert.ok(built.length, 'it produces stops');
  for (const stop of built) {
    const r = stop.result;
    if (r.kind === 'michelin') {
      // These carry no coordinates, so they are linked by name and must have one.
      assert.ok(r.pick.name && r.pick.city, 'a MICHELIN stop has the name and city its link is built from');
      continue;
    }
    const [lat, lon] = r.kind === 'pick' ? [r.pick.lat, r.pick.lon] : [r.row[4], r.row[5]];
    assert.ok(Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)), 'every other stop has coordinates to link to');
  }
});

test('danger in the chat hands off to I need help — the demo pivot', async () => {
  const chat = await readFile(new URL('../dist/captain-chat.mjs', import.meta.url), 'utf8');

  // The mind-map's red arrow: Danger talk -> I need help, automatically.
  assert.match(chat, /if \(request\.danger\) \{ dangerCard\(\); return; \}/,
    'a danger request switches instead of answering in the chat');
  assert.match(chat, /if \(request\.personal\) \{ personalCard\(\); return; \}/,
    'and so does a personal-safety request');

  const handoff = chat.match(/const switchToHelp[\s\S]*?\n    \};/)[0];
  assert.match(handoff, /handOff\(kind, message\)/,
    'the report the person already typed is carried over, not retyped');
  assert.match(handoff, /location\.hash = '#guide'/,
    'and the page actually moves to I need help');
  assert.match(handoff, /sr-guide-handoff/,
    'including when the guide page is already open');
  assert.match(handoff, /tel:\$\{kind === 'personal' \? 110 : 119\}/,
    'with the right emergency number stayed on screen: 110 personal, 119 rescue');

  // understand() must actually classify a plain danger sentence as danger.
  const danger = understand('There is a fire in my building and I am trapped');
  assert.ok(danger.danger, 'a trapped-in-a-fire report reads as danger');
});

test('a hazard in the past or as a hypothetical is not an emergency', () => {
  // Someone describing what they lived through should get support, not "call 119".
  for (const text of [
    'There was an earthquake last year',
    'I keep feeling shaky since the earthquake',
    'If there were an earthquake what would I do',
    'What should I do if there is a fire',
    'We had a typhoon last week'
  ]) assert.equal(understand(text).danger, false, `not an emergency: ${text}`);
});

test('anything happening now still escalates, even beside a past mention', () => {
  for (const text of [
    'The building is shaking',
    'There is a fire in my building and I am trapped',
    'Help me, the building is on fire right now',
    // The guard must not be defeated by mentioning the past first.
    'There was an earthquake last year and now the building is shaking again',
    '地震了，我在三樓',
    'Toi bi mac ket trong thang may'
  ]) assert.equal(understand(text).danger, true, `still an emergency: ${text}`);
});

test('a crisis disclosure is never de-escalated by a past marker', () => {
  // The one case where happeningNow() must not be allowed to downgrade anything.
  const past = understand('I tried to kill myself last year and I want to again');
  assert.ok(past.mood === 'crisis' || past.danger, 'crisis survives a past marker');
  assert.equal(happeningNow('a fire last year'), false, 'the helper reads a past marker');
  assert.equal(happeningNow('a fire right now'), true, 'and a present one wins');
  assert.equal(happeningNow('the building is shaking'), true, 'with no marker, assume now');
});

test('fear with no hazard named asks one urgency question instead of guessing', async () => {
  const chat = await readFile(new URL('../dist/captain-chat.mjs', import.meta.url), 'utf8');

  // understand() now reports how many hazards the reviewed rules actually found.
  assert.equal(understand('I am scared, please help').hazards, 0, 'no hazard in a bare plea');
  assert.ok(understand('The building is shaking').hazards > 0, 'but a named hazard is counted');

  // The question fires only when nothing concrete was identified...
  assert.match(chat, /if \(request\.mood !== 'crisis' && !request\.hazards && !request\.topics\.length && UNCLEAR_URGENCY\.test\(message\)\)/,
    'the question is gated on zero hazards');
  // ...and the danger branch still follows it, so a named hazard escalates as before.
  const order = chat.indexOf('awaitingUrgency = { message');
  assert.ok(order > 0 && chat.indexOf('if (request.danger) { dangerCard(); return; }') > order,
    'the danger branch is still present, after the question');
  assert.ok(chat.indexOf('if (request.personal) { personalCard(); return; }') < order,
    'and personal safety is still checked first');

  // Both call options stay on screen while the question is outstanding.
  const block = chat.match(/awaitingUrgency = \{ message[\s\S]*?return;\n    \}/)[0];
  assert.match(block, /tel:119/, '119 stays reachable');
  assert.match(block, /tel:110/, 'and 110');
});

test('the urgency answer escalates on yes and supports on no', async () => {
  const chat = await readFile(new URL('../dist/captain-chat.mjs', import.meta.url), 'utf8');
  const handler = chat.match(/if \(urgency && URGENCY_ANSWER[\s\S]*?\n    \}/)[0];

  assert.match(handler, /message = urgency\.message;/,
    'a yes carries the original report over, not the word "yes"');
  assert.match(handler, /switchToHelp\('danger'/, 'and hands off to I need help');
  assert.match(handler, /answerMood\(urgency\.mood/, 'a no gives the supportive reply instead');

  // Only a short answer counts, so a new description is a new situation.
  assert.equal(/^(?:yes|yeah|yep|yup|i am|i think so|no|nope|not sure|是|對|有|不是|沒有|沒|co|khong|chua|roi)[.!?。！]?$/i
    .test('There is a fire in my building'), false, 'a fresh report is not swallowed as an answer');

  // Copy exists in all three languages.
  for (const key of ['urgencyAsk', 'urgencyNo']) {
    assert.ok(chat.split(`${key}:`).length - 1 >= 3, `${key} is localized in en, zh and vi`);
  }
});

test('mental-health steps say they are saved guidance until a provider answers', async () => {
  const chat = await readFile(new URL('../dist/captain-chat.mjs', import.meta.url), 'utf8');
  const fn = chat.match(/async function answerMood[\s\S]*?\n  \}/)[0];

  // The reviewed steps render first and stay if the provider fails, so they must say so.
  assert.match(fn, /<small class="hint">\$\{esc\(t\.savedTag\)\}<\/small>/,
    'the steps carry a saved-guidance label');
  const labelAt = fn.indexOf('t.savedTag'), fetchAt = fn.indexOf("fetch('/api/assist'");
  assert.ok(labelAt < fetchAt, 'applied before the request, not only after it fails');

  // And a real answer replaces them with the provider named.
  assert.match(fn, /AI · \$\{esc\(data\.provider\)\}/, 'a real reply names its provider');
  assert.match(fn, /if \(!response\.ok\) return;/, 'a failed request leaves the labelled steps');

  for (const lang of ['en', 'zh', 'vi']) void lang;
  assert.ok(chat.split('savedTag:').length - 1 >= 3, 'the label exists in all three languages');
});
