import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountVisuals, visualGuides} from '../dist/visuals.mjs';

const sprite = readFileSync(new URL('../dist/assets/safety-scenes.svg', import.meta.url), 'utf8');
function viewer() {
  const selector = new EventTarget();
  const article = {innerHTML:''};
  const el = {innerHTML:'', querySelector: key => key === 'select' ? selector : article};
  return {el, selector, article};
}

test('Every bilingual guide has its own local scene, plain-language action, refuge, next step and source', () => {
  const ids = [...sprite.matchAll(/<symbol id="([^"]+)"/gu)].map(match => match[1]);
  assert.deepEqual(ids.sort(), visualGuides.map(g=>g.id).sort());
  const definitions = new Set([...sprite.matchAll(/\bid="([^"]+)"/gu)].map(m=>m[1]));
  for (const ref of sprite.matchAll(/<use href="#([^"]+)"/gu)) assert.ok(definitions.has(ref[1]));
  for (const g of visualGuides) {
    for (const key of ['name','action','place','next','alt']) {
      assert.match(g[key][0], /[a-z]/iu);
      assert.match(g[key][1], /[\u4e00-\u9fff]/u);
    }
    assert.match(g.source[2], /^https:\/\//u);
    assert.ok(g.source[0] && g.source[1]);
  }
});

test('A result can open the matching hazard and all options switch immediately in both languages', () => {
  for (const [lang,index] of [['en',0],['zh',1]]) {
    const {el,selector,article} = viewer();
    const cleanup = mountVisuals(el,lang,'lost_hiker');
    assert.match(el.innerHTML,/label for="visual-hazard"/u);
    assert.match(el.innerHTML,/aria-live="polite"/u);
    assert.match(article.innerHTML,/safety-scenes\.svg#lost_hiker/u);
    for (const g of visualGuides) {
      selector.value = g.id;
      selector.dispatchEvent(new Event('change'));
      for (const key of ['action','place','next','alt']) assert.ok(article.innerHTML.includes(g[key][index]));
      assert.ok(article.innerHTML.includes('safety-scenes.svg#' + g.id));
      assert.ok(article.innerHTML.includes(g.source[2]));
      assert.match(article.innerHTML,/role="img" aria-label="/u);
    }
    cleanup();
    const previous = article.innerHTML;
    selector.value = 'flood';
    selector.dispatchEvent(new Event('change'));
    assert.equal(article.innerHTML, previous);
  }
});

test('Unsupported initial hazard falls back to the earthquake guide', () => {
  const {el,article} = viewer();
  mountVisuals(el,'zh-TW','unknown');
  assert.match(article.innerHTML,/地震/u);
  assert.match(article.innerHTML,/safety-scenes\.svg#earthquake/u);
});
