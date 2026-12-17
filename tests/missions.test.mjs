import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dialHref, findRegions, makeRegionIndex, regionCodes} from '../dist/missions.mjs';

const data = JSON.parse(await readFile(new URL('../dist/assets/missions.json',import.meta.url),'utf8'));

test('country search covers ISO regions, Kosovo, Somaliland and the EU, including regions without a mission', () => {
  const index = makeRegionIndex();
  assert.equal(new Set(regionCodes).size,252);
  for (const [query,code] of [['Nepal','NP'],['Bangladesh','BD'],['India','IN'],['印度','IN'],['usa','US'],['UK','GB'],['Somaliland','SOMALILAND'],['Kosovo','XK'],['Palestine','PS'],['Holy','VA']]) {
    assert.ok(findRegions(index,query).some(row => row.code === code),query);
  }
  const chinese = makeRegionIndex('zh');
  assert.equal(chinese.find(row => row.code === 'IN').label,'印度');
  assert.equal(findRegions(index,'not-a-country-name').length,0);
  assert.ok(!data.offices.some(o => o.region === 'NP'));
});

test('all Taiwan office records map to searchable regions, preserve bilingual identity and offer dialable office lines', () => {
  assert.equal(data.offices.length,67);
  assert.equal(new Set(data.offices.map(o => o.region)).size,60);
  for (const office of data.offices) {
    assert.ok(regionCodes.includes(office.region));
    assert.ok(office.en && office.zh && office.addressEn && office.addressZh);
    assert.ok(dialHref(office.phone),office.en);
    if (office.url) assert.match(new URL(office.url).protocol,/^https?:$/);
  }
  assert.equal(dialHref('02-2758-8320～25'),'tel:0227588320');
  assert.equal(dialHref('02-2873-6310/11'),'tel:0228736310');
  assert.equal(dialHref('javascript:alert(1)'),null);
});

test('an office number is independent from a sourced emergency line and every emergency entry carries its scope', () => {
  assert.ok(data.offices.some(o => o.region === 'IN' && o.phone === '02-2729-5154'));
  assert.equal(data.emergency.IN[0].phone,'0963-572-079');
  assert.equal(data.emergency.NP, undefined);
  for (const [code,contacts] of Object.entries(data.emergency)) {
    assert.ok(regionCodes.includes(code));
    for (const item of contacts) {
      assert.ok(dialHref(item.phone));
      assert.ok(item.en && item.zh);
      assert.equal(new URL(item.source).protocol,'https:');
    }
  }
});
