import test from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../dist/engine.mjs';
import { quickSituations,applyQuickVietnamese } from '../dist/quick.mjs';
import { bearingDegrees } from '../dist/shelters.mjs';
import { familyDraft } from '../dist/connect.mjs';

test('Hualien quick choices show immediate Vietnamese earthquake and bleeding actions',()=>{
  assert.equal(quickSituations.length,12);
  const quake=quickSituations.find(x=>x.id==='quake'),injury=quickSituations.find(x=>x.id==='injury');
  const quakeResult=applyQuickVietnamese(classify(quake.input),quake);
  const injuryResult=applyQuickVietnamese(classify(injury.input),injury);
  assert.equal(quakeResult.urgency,'immediate');
  assert.match(quakeResult.steps[0],/che đầu/);
  assert.equal(injuryResult.urgency,'immediate');
  assert.match(injuryResult.steps[0],/119/);
  assert.match(injuryResult.steps[0],/không rút ra/);
  assert.ok(injuryResult.sources.some(x=>x.url.includes('nhs.uk')));
  assert.match(familyDraft(injuryResult,'vi'),/Đài Loan/);
});
test('bleeding guidance does not give direct pressure over an embedded object',()=>{
  const result=classify('Someone is bleeding heavily.');
  assert.equal(result.urgency,'immediate');
  assert.match(result.steps[0],/either side/);
  assert.match(result.steps[0],/119/);
  assert.match(classify('I cut my leg on broken glass').steps[0],/embedded/);
  assert.equal(Math.round(bearingDegrees(25,121,26,121)),0);
  assert.equal(Math.round(bearingDegrees(25,121,25,122)),90);
});
