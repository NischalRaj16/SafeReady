import test from 'node:test';
import assert from 'node:assert/strict';
import { saveMoodEntry, loadWellness, deleteMoodEntry, wellnessSummary, moodChartSvg } from '../dist/wellness.mjs';

function memStorage() {
  const map = new Map();
  return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
}

test('wellness tracker saves, summarizes, renders SVG trend, and deletes entries', () => {
  const store = memStorage();
  const now = Date.now();
  saveMoodEntry({ mood: 'anxious', note: 'Before exam', habits: ['4-4-6 breathing'], at: now - 3600_000 }, store);
  saveMoodEntry({ mood: 'calm', note: 'Felt better after breathing', habits: ['Drank water', '4-4-6 breathing'], at: now }, store);
  const all = loadWellness(store);
  assert.equal(all.length, 2);
  assert.equal(all[0].mood, 'calm');
  const sum = wellnessSummary(all, now);
  assert.equal(sum.weekCount, 2);
  assert.equal(sum.avgScore, 3.5);
  const svg = moodChartSvg(all);
  assert.match(svg, /<svg/);
  assert.match(svg, /<polyline/);
  const remaining = deleteMoodEntry(all[0].id, store);
  assert.equal(remaining.length, 1);
});
