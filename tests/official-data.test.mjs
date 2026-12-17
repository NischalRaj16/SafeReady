import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('refreshed earthquake shelter snapshot has plausible Taiwan coordinates',()=>{
  const rows=JSON.parse(readFileSync(new URL('../dist/assets/shelters.json',import.meta.url)));
  assert.equal(rows.length,4339);
  assert.ok(rows.every(r=>r.length===5&&typeof r[0]==='string'&&r[0]&&Number.isFinite(r[3])&&Number.isFinite(r[4])&&r[3]>=21.5&&r[3]<=26.6&&r[4]>=117.8&&r[4]<=123.3));
});

test('MOFA directory records current review date and safe office links',()=>{
  const data=JSON.parse(readFileSync(new URL('../dist/assets/missions.json',import.meta.url)));
  assert.equal(data.checked,'2026-12-08');
  assert.equal(data.offices.length,67);
  assert.ok(data.offices.every(o=>o.en&&o.phone&&o.addressEn&&(!o.url||['https:','http:'].includes(new URL(o.url).protocol))));
});
