import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isCrisis, crisisOptions } from '../chat-guard.mjs';

// The in-page check in dist/captain-chat.mjs already treats these as crisis wording.
// The server pre-check gates the crisis card and the no-API-key path, so it must not be narrower.
test('the server pre-check covers the same explicit phrases as the in-page check', () => {
  for (const phrase of [
    'I want to end my life tonight.', 'I want to end it all tonight.',
    'There is no reason to live.', 'i wanna die', 'I have been thinking about suicide.'
  ]) assert.ok(isCrisis(phrase), phrase);
});

test('ordinary distress and unclear text are not treated as explicit intent', () => {
  for (const phrase of [
    'I am very stressed about my exam next week.', 'mrzzp74 qplv88',
    'The building shook and I cannot reach my family.', 'I am exhausted from caring for my mother.'
  ]) assert.equal(isCrisis(phrase), false, phrase);
});

test('crisis options reach the 24-hour support line, and the popup can display every number offered', async () => {
  const numbers = crisisOptions.calls.map(call => call.number);
  assert.ok(numbers.includes('119'), 'emergency rescue is offered');
  assert.ok(numbers.includes('1925'), 'the 24-hour mental health line is offered');
  for (const call of crisisOptions.calls) assert.equal(call.href, 'tel:' + call.number, call.number);

  const popup = await readFile(new URL('../dist/cat-popup.mjs', import.meta.url), 'utf8');
  const allowed = popup.match(/\/\^\(([\d|]+)\)\$\//)?.[1].split('|');
  assert.ok(allowed, 'the popup filters crisis numbers through an allowlist');
  for (const number of numbers) assert.ok(allowed.includes(number), number + ' can reach the user');
});
