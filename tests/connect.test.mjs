import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeSmsUri, formatPosition, familyDraft, speakGuidance, stopGuidance} from '../dist/connect.mjs';

test('SMS preserves reviewed text, encodes special characters and normalizes numbers', () => {
  const body = '請回覆 me & family?\nLocation = 24, 121 + trail #2';
  const uri = new URL(makeSmsUri('(+886) 912-345-678，0912-222-333', body));
  assert.equal(uri.protocol, 'sms:');
  assert.equal(uri.pathname, '+886912345678,0912222333');
  assert.equal(uri.searchParams.get('body'), body);
  assert.equal([...uri.searchParams].length, 1);
});

test('an invalid, absent, short-code, or mixed recipient list cannot produce a family handoff', () => {
  for (const number of ['', '119', '110', 'sms:0912345678', '0912345678?cc=123', '0912345678,119', '0912345678,']) {
    assert.equal(makeSmsUri(number, 'Check in'), null);
  }
  assert.equal(makeSmsUri('+886912345678', '   '), null);
});

test('location estimates carry precision and measurement time without treating zero as missing', () => {
  const position = {coords:{latitude:0, longitude:121.5, accuracy:12.6}, timestamp:Date.UTC(2026,0,20,12)};
  assert.match(formatPosition(position), /0\.00000, 121\.50000.*±13 m.*measured/);
  assert.match(formatPosition(position, 'zh'), /約略位置.*13 公尺.*定位時間/);
  assert.equal(formatPosition({...position, coords:{latitude:91, longitude:121.5}}),'');
});

test('family drafts are editable neutral suggestions, with separate shorter and calmer wording in both languages', () => {
  const context = {hazards:['earthquake'], needs:['family_contact', 'emotional_support']};
  for (const [language, phrase] of [['en','possible earthquake'],['zh','地震']]) {
    const initial = familyDraft(context, language);
    assert.ok(initial.includes(phrase));
    assert.ok(familyDraft(context, language, 'short').length < initial.length);
    assert.notEqual(familyDraft(context, language, 'calm'), initial);
    assert.ok(!familyDraft(undefined, language).includes(phrase));
  }
});

test('reading uses a matching installed voice and completes once when stopped or finished', () => {
  const installed = {lang:'zh-TW', localService:true};
  const outcomes = [];
  let last;
  globalThis.window = {
    SpeechSynthesisUtterance: class {constructor(text) {this.text = text;}},
    speechSynthesis: {
      getVoices: () => [installed], cancel: () => {},
      speak: utterance => {last = utterance;},
    },
  };
  try {
    assert.ok(speakGuidance('請留意周遭。', 'zh', status => outcomes.push(status)));
    assert.equal(last.voice, installed);
    stopGuidance();
    last.onerror();
    assert.deepEqual(outcomes, ['stopped']);
    assert.ok(speakGuidance('Read guidance', 'en', status => outcomes.push(status)));
    last.onend();
    last.onend();
    assert.deepEqual(outcomes, ['stopped','end']);
  } finally {
    delete globalThis.window;
  }
});

// Voice input is the one path a frightened person may reach for first, so a failing browser
// speech provider must hand over to server transcription rather than telling them to check a cable.
function voiceHarness({recognition = true, recorder = false} = {}) {
  const el = () => ({children: [], className: '', textContent: '', innerHTML: '', attrs: {},
    replaceChildren() { this.children = []; },
    append(...kids) { this.children.push(...kids); },
    setAttribute(k, v) { this.attrs[k] = v; }});
  const recognitions = [];
  class FakeRecognition {
    constructor() { recognitions.push(this); }
    start() {} stop() {} abort() {}
  }
  const mic = {processor: null};
  function FakeContext() { this.sampleRate = 48000; this.destination = {}; }
  FakeContext.prototype.createMediaStreamSource = () => ({connect() {}, disconnect() {}});
  FakeContext.prototype.createScriptProcessor = () => (mic.processor = {onaudioprocess: null, connect() {}, disconnect() {}});
  FakeContext.prototype.close = async () => {};
  globalThis.document = {createElement: () => el()};
  globalThis.window = {AudioContext: FakeContext};
  if (recognition) globalThis.window.SpeechRecognition = FakeRecognition;
  Object.defineProperty(globalThis, 'navigator', {
    value: {mediaDevices: {getUserMedia: recorder
      ? async () => ({getTracks: () => [{stop() {}}]})
      : () => new Promise(() => {})}}, configurable: true, writable: true});
  // Feeds one buffer to the live recorder, as the browser's audio graph would.
  mic.feed = level => mic.processor.onaudioprocess({inputBuffer: {getChannelData: () => {
    const frame = new Float32Array(4096);
    for (let i = 0; i < frame.length; i += 1) frame[i] = Math.sin(i / 8) * level;
    return frame;
  }}});
  return {host: el(), textarea: {value: '', maxLength: -1, dispatchEvent() {}}, recognitions, mic};
}

test('a browser speech failure hands over to server transcription instead of blaming the microphone', async () => {
  const {mountVoice} = await import('../dist/connect.mjs');
  const {host, textarea, recognitions} = voiceHarness();
  try {
    mountVoice(host, textarea, 'en');
    const [button, , status] = host.children;
    button.onclick();
    recognitions.at(-1).onerror({error: 'network'});
    assert.doesNotMatch(status.textContent, /Check your microphone/,
      'a provider outage is recoverable, so it must not end in the microphone error');
  } finally { delete globalThis.document; delete globalThis.window; }
});

test('silence is reported as not heard, not as a broken microphone', async () => {
  const {mountVoice} = await import('../dist/connect.mjs');
  const {host, textarea, recognitions} = voiceHarness();
  try {
    mountVoice(host, textarea, 'en');
    const [button, , status] = host.children;
    button.onclick();
    recognitions.at(-1).onerror({error: 'no-speech'});
    assert.match(status.textContent, /couldn.t hear/i);
  } finally { delete globalThis.document; delete globalThis.window; }
});

test('a finished transcript lands in the box for the person to read, and is not sent for them', async () => {
  const {mountVoice} = await import('../dist/connect.mjs');
  const {host, textarea, recognitions} = voiceHarness();
  try {
    const submits = [];
    textarea.form = {
      requestSubmit: () => submits.push('requestSubmit'),
      dispatchEvent: () => submits.push('dispatchEvent'),
      querySelector: () => ({textContent: 'Get guidance'})
    };
    mountVoice(host, textarea, 'en');
    const [, , status] = host.children;
    host.children[0].onclick();
    recognitions.at(-1).onresult({resultIndex: 0, results: [{isFinal: true, 0: {transcript: 'The building is shaking'}}]});
    assert.equal(textarea.value, 'The building is shaking', 'the words appear in the box');
    assert.deepEqual(submits, [], 'and nothing is submitted: pressing send stays the person\u2019s own act');
    // That status line is now the only instruction, so it must name the real button.
    assert.match(status.textContent, /Get guidance/, 'and it says which button sends it');
  } finally { delete globalThis.document; delete globalThis.window; }
});

// A transcriber asked to caption silence answers with a confident, invented pleasantry
// ("Thank you."). The recording is judged by its own energy so that never gets asked.
async function record(level) {
  const {mountVoice} = await import('../dist/connect.mjs');
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (...args) => { calls.push(args); return Promise.resolve({ok: true, json: async () => ({text: 'Thank you.'})}); };
  const {host, textarea, mic} = voiceHarness({recognition: false, recorder: true});
  try {
    mountVoice(host, textarea, 'en');
    const [button, , status] = host.children;
    button.onclick();
    await new Promise(resolve => setTimeout(resolve, 0));
    mic.feed(level);
    button.onclick();
    await new Promise(resolve => setTimeout(resolve, 0));
    return {sent: calls.length, text: textarea.value, status: status.textContent};
  } finally { globalThis.fetch = realFetch; delete globalThis.document; delete globalThis.window; }
}

test('near-silence is never sent for transcription, so no phrase can be invented from it', async () => {
  const quiet = await record(0.0005);
  assert.equal(quiet.sent, 0, 'a silent recording never reaches the transcriber');
  assert.equal(quiet.text, '', 'so an invented transcript never reaches the box');
  assert.match(quiet.status, /couldn.t hear/i, 'and the person is told plainly, not blamed');
});

test('speech-level audio is still transcribed', async () => {
  const spoken = await record(0.3);
  assert.equal(spoken.sent, 1, 'real speech reaches the transcriber');
  assert.equal(spoken.text, 'Thank you.', 'and whatever it returns lands in the box to review');
});

test('words appear in the box while they are still being spoken', async () => {
  const {mountVoice} = await import('../dist/connect.mjs');
  const {host, textarea, recognitions} = voiceHarness();
  try {
    textarea.form = {querySelector: () => ({textContent: 'Get guidance'})};
    mountVoice(host, textarea, 'en');
    host.children[0].onclick();
    const recognition = recognitions.at(-1);
    assert.equal(recognition.interimResults, true, 'interim results are what make it live');
    assert.equal(recognition.continuous, true, 'and it survives the pauses inside a sentence');

    // Provisional text lands immediately.
    recognition.onresult({resultIndex: 0, results: [{isFinal: false, 0: {transcript: 'the building is'}}]});
    assert.equal(textarea.value, 'the building is', 'the words show before they are confirmed');

    // A longer guess replaces the shorter one rather than stacking on it.
    recognition.onresult({resultIndex: 0, results: [{isFinal: false, 0: {transcript: 'the building is shaking'}}]});
    assert.equal(textarea.value, 'the building is shaking', 'a revised guess replaces the earlier one');

    // Confirmed text stays after the microphone stops; provisional text does not.
    recognition.onresult({resultIndex: 0, results: [
      {isFinal: true, 0: {transcript: 'the building is shaking'}},
      {isFinal: false, 0: {transcript: ' and I am sc'}}
    ]});
    assert.equal(textarea.value, 'the building is shaking and I am sc', 'both show while listening');
    recognition.onend();
    assert.equal(textarea.value, 'the building is shaking', 'the half-heard tail is dropped on stop');
  } finally { delete globalThis.document; delete globalThis.window; }
});

test('dictation adds to what was already typed instead of replacing it', async () => {
  const {mountVoice} = await import('../dist/connect.mjs');
  const {host, textarea, recognitions} = voiceHarness();
  try {
    textarea.value = 'I am on the third floor.';
    textarea.form = {querySelector: () => ({textContent: 'Get guidance'})};
    mountVoice(host, textarea, 'en');
    host.children[0].onclick();
    recognitions.at(-1).onresult({resultIndex: 0, results: [{isFinal: true, 0: {transcript: 'The lift is not working'}}]});
    assert.equal(textarea.value, 'I am on the third floor. The lift is not working', 'typed text is kept');
  } finally { delete globalThis.document; delete globalThis.window; }
});

test('the chat microphone types rather than sends', async () => {
  const source = await readFile(new URL('../dist/captain-chat.mjs', import.meta.url), 'utf8');
  const block = source.match(/recognition\.lang = 'en-US';[\s\S]*?recognition\.start\(\);/)[0];
  assert.match(block, /recognition\.interimResults = true;/, 'the chat mic is live too');
  assert.ok(!/answer\(words/.test(block), 'speaking no longer posts the message by itself');
  assert.match(block, /write\(\(finals \+ interim\)\.trim\(\)\)/, 'it writes into the input instead');
  // The recorded fallback must not send either.
  const recorded = source.match(/const data = await res\.json\(\);[\s\S]*?catch \{ if \(!abort/)[0];
  assert.ok(!/answer\(String\(data\.text\)/.test(recorded), 'the transcribed fallback does not send either');
}, {});

// --- Section 4: the family message must be reviewed before any composer opens ---

const connectSource = () => readFile(new URL('../dist/connect.mjs', import.meta.url), 'utf8');

test('the send action says what it will and will not do', async () => {
  const source = await connectSource();
  assert.match(source, /reviewNote: 'Opens your messaging app\. Tap Send there to complete\.'/,
    'the helper text is the one the brief specifies, word for word');
  assert.match(source, /openSms: 'Send your message'/, 'and the action is named for what the person is doing');

  // The web app cannot see whether a message left the device, so it must never imply it did.
  for (const claim of [/\bmessage sent\b/i, /\bdelivered\b/i, /\bwe sent\b/i, /\bsending now\b/i]) {
    assert.ok(!claim.test(source), `copy must not claim delivery: ${claim}`);
  }
});

test('a review is dropped the moment any part of what was reviewed changes', async () => {
  const source = await connectSource();
  // Recipient, message and the location toggle.
  assert.match(source, /for \(const input of \[ui\.phone, ui\.body, ui\.includeGps\]\) input\.addEventListener\('input', discardReview\)/,
    'the three fields that make up the message all drop the review');
  // And the send link cannot survive a discard.
  const discard = source.match(/function discardReview\(\) \{[\s\S]*?\n  \}/)[0];
  assert.match(discard, /ui\.sms\.removeAttribute\('href'\)/, 'the composer link is removed, not just hidden');
  assert.match(discard, /ui\.receipt\.hidden = true/, 'and the reviewed block goes with it');
});

test('the composer receives exactly the recipient and text that were reviewed', () => {
  const phone = '+886900000000';
  const body = 'I am safe. I will call you tonight.';
  const uri = makeSmsUri(phone, body);
  assert.ok(uri.startsWith('sms:+886900000000?'), 'the number is carried through unchanged');
  const carried = new URLSearchParams(uri.slice(uri.indexOf('?') + 1)).get('body');
  assert.equal(carried, body, 'and the text is the reviewed text, character for character');
});

test('an unusable recipient produces no composer link at all', () => {
  for (const bad of ['', 'not a number', '12']) {
    assert.equal(makeSmsUri(bad, 'Hello'), null, `refuses to build a link for ${bad || 'an empty number'}`);
  }
  assert.equal(makeSmsUri('+886900000000', '   '), null, 'and refuses an empty message');
});

test('a group message warns that recipients can see each other', async () => {
  const source = await connectSource();
  assert.match(source, /recipients may see each other/i, 'the person is told before they send to several numbers');
  const uri = makeSmsUri('+886900000000, +886900000001', 'Checking in.');
  assert.ok(uri.startsWith('sms:+886900000000,+886900000001?'), 'both recipients are carried through');
});

test('the two-step send is explained before the first step, not only after it', async () => {
  const connect = await readFile(new URL('../dist/connect.mjs', import.meta.url), 'utf8');

  // The send button only appears inside the review card. Someone looking at the form
  // for the first time must be told that, or they look for a Send button that is not
  // there yet - which is exactly what happened.
  const form = connect.match(/data-id="review">\$\{t\.review\}<\/button>[\s\S]{0,160}/)[0];
  assert.match(form, /t\.reviewHint/, 'the hint sits with the Review button itself');

  for (const lang of ['en', 'zh', 'vi']) assert.ok(
    connect.includes('reviewHint'), `reviewHint exists for ${lang}`);
  assert.ok(connect.split('reviewHint').length - 1 >= 4, 'defined in all three languages and used once');

  // And nothing here claims the message was sent - the web app cannot know that.
  assert.doesNotMatch(connect, /\b(message sent|sent successfully|delivered)\b/i,
    'no delivery claim the app cannot verify');
});
