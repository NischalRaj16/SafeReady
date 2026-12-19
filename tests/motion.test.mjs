import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Motion is an enhancement on an emergency app. These tests exist to stop it ever
// becoming something the content waits for.

function domHarness({ reduce = false } = {}) {
  const appended = [];
  const head = { append: node => appended.push(node) };
  globalThis.document = { createElement: () => ({ set onload(fn) { this._load = fn; }, set onerror(fn) { this._error = fn; } }), head };
  globalThis.window = { matchMedia: () => ({ matches: reduce }) };
  return { appended };
}

function clearDom() { delete globalThis.document; delete globalThis.window; }

test('someone who asked for reduced motion gets none, and downloads no animation library', async () => {
  const { appended } = domHarness({ reduce: true });
  try {
    const { loadMotion, enter, open } = await import('../dist/motion.mjs?reduced');
    assert.equal(await loadMotion(), null, 'no animation engine is handed back');
    // The helpers must still be safe to call: callers should not branch on preference.
    await enter({ isConnected: true });
    await open({ isConnected: true });
    assert.deepEqual(appended, [], 'and nothing was fetched to tell them so');
  } finally { clearDom(); }
});

test('when the library cannot be fetched the helpers resolve quietly, so content still shows', async () => {
  const { appended } = domHarness({ reduce: false });
  try {
    const { loadMotion } = await import('../dist/motion.mjs?offline');
    const settled = loadMotion();
    assert.equal(appended.length, 1, 'it tries once');
    appended[0]._error();            // offline, or blocked
    assert.equal(await settled, null, 'and failure is an absence of motion, not an error');
  } finally { clearDom(); }
});

test('motion replays an arrival rather than producing the content', async () => {
  const source = await readFile(new URL('../dist/motion.mjs', import.meta.url), 'utf8');
  // gsap.from animates *towards* the element's existing state, so a missing library
  // leaves it visible. gsap.to on a hidden element would leave it hidden forever.
  assert.match(source, /gsap\.from\(live,/, 'elements enter from a hidden state into the one they are already in');
  assert.ok(!/opacity:\s*0\s*\}\)/.test(source.replace(/gsap\.to\(node, \{ opacity: 0[^\n]*/g, '')),
    'nothing is left parked at zero opacity');
  assert.match(source, /node\?\.isConnected/, 'a node removed while loading is not animated back in');

  // Durations must stay on the allowed tokens, and only transform/opacity may animate.
  const durations = source.match(/export const DURATION = \{([^}]*)\}/)[1];
  for (const value of durations.match(/[\d.]+/g)) {
    assert.ok(['0.1', '0.15', '0.2', '0.3'].includes(value), `${value}s is not one of the allowed durations`);
  }
  for (const property of ['width', 'height', 'margin', 'padding', 'left', 'top']) {
    assert.ok(!new RegExp(`\\b${property}:`).test(source), `${property} must not be animated`);
  }
});

test('the animation library is kept out of the offline bundle', async () => {
  const worker = await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8');
  assert.match(worker, /'\.\/motion\.mjs'/, 'the small wrapper is cached, so the app still boots offline');
  assert.ok(!/gsap/i.test(worker), 'the library itself is not, so an offline visitor pays nothing for motion');
});

// The main navigation asked for a "heart" glyph that was never drawn, so the Wellness
// tracker item rendered an empty box on every page and nothing failed.
test('every icon the interface asks for actually exists', async () => {
  const { readdir } = await import('node:fs/promises');
  const dir = new URL('../dist/', import.meta.url);
  const files = (await readdir(dir)).filter(name => name.endsWith('.mjs'));
  const icons = await readFile(new URL('icons.mjs', dir), 'utf8');
  const defined = new Set([...icons.matchAll(/^\s{2}([a-z]+):'/gm)].map(m => m[1]));
  assert.ok(defined.has('heart'), 'the navigation glyph is drawn');

  const missing = [];
  for (const file of files) {
    const source = await readFile(new URL(file, dir), 'utf8');
    // Literal calls, plus the inline arrays the navigation builds its glyphs from.
    for (const [, name] of source.matchAll(/\bicon\('([a-z]+)'\)/g)) {
      if (!defined.has(name)) missing.push(`${file}: icon('${name}')`);
    }
    for (const [, list] of source.matchAll(/icon\(\[([^\]]+)\]\[/g)) {
      for (const [, name] of list.matchAll(/'([a-z]+)'/g)) {
        if (!defined.has(name)) missing.push(`${file}: icon([… '${name}' …])`);
      }
    }
  }
  assert.deepEqual(missing, [], 'no surface asks for a glyph that was never drawn');
});
