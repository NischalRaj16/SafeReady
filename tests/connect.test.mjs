import test from 'node:test';
import assert from 'node:assert/strict';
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
function voiceHarness() {
  const el = () => ({children: [], className: '', textContent: '', innerHTML: '', attrs: {},
    replaceChildren() { this.children = []; },
    append(...kids) { this.children.push(...kids); },
    setAttribute(k, v) { this.attrs[k] = v; }});
  const recognitions = [];
  class FakeRecognition {
    constructor() { recognitions.push(this); }
    start() {} stop() {} abort() {}
  }
  globalThis.document = {createElement: () => el()};
  globalThis.window = {SpeechRecognition: FakeRecognition, AudioContext: function () {}};
  Object.defineProperty(globalThis, 'navigator', {
    value: {mediaDevices: {getUserMedia: () => new Promise(() => {})}}, configurable: true, writable: true});
  return {host: el(), textarea: {value: '', maxLength: -1, dispatchEvent() {}}, recognitions};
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
    assert.match(status.textContent, /did not catch/);
  } finally { delete globalThis.document; delete globalThis.window; }
});

test('a finished transcript is handed to the caller so support can follow from it', async () => {
  const {mountVoice} = await import('../dist/connect.mjs');
  const {host, textarea, recognitions} = voiceHarness();
  const heard = [];
  try {
    mountVoice(host, textarea, 'en', value => heard.push(value));
    host.children[0].onclick();
    recognitions.at(-1).onresult({resultIndex: 0, results: [{isFinal: true, 0: {transcript: 'The building is shaking'}}]});
    assert.equal(textarea.value, 'The building is shaking', 'the words appear in the box');
    assert.deepEqual(heard, ['The building is shaking'], 'and the caller is told, so guidance can run');
  } finally { delete globalThis.document; delete globalThis.window; }
});
