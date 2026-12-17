import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classify} from '../dist/engine.mjs';
import {createHandoff, prompts} from '../integration/handoff.mjs';

// Includes the team's milestone and reports from visitors, students, hikers
// and residents. Every row exercises the same entry point as the UI.
const cases = [
  ['Linh after shaking', 'The building shook so hard, I’m really scared, and I can’t reach my brother.', 'en', ['earthquake'], ['emotional_support','family_contact'], 'caution'],
  ['Dorm shaking now', "The floor is shaking. I'm frightened and separated from my family.", 'en', ['earthquake'], ['immediate_safety','emotional_support','family_contact'], 'immediate'],
  ['Apartment fire', 'My kitchen is on fire. I am panicking.', 'en', ['fire'], ['immediate_safety','emotional_support'], 'immediate'],
  ['Blocked stairwell', '宿舍樓梯間有濃煙，我被困在三樓。', 'zh', ['fire','trapped'], ['rescue'], 'immediate'],
  ['Flooded street', 'Floodwater is rising outside the station.', 'en', ['flood'], ['immediate_safety'], 'immediate'],
  ['Hiking injury', 'I am hiking alone, lost and injured.', 'en', ['lost_hiker','medical'], ['rescue','orientation'], 'immediate'],
  ['Lost hiker', '我在步道迷路，找不到路。', 'zh', ['lost_hiker'], ['rescue','orientation'], 'immediate'],
  ['Lost urban visitor', 'First time in Taipei. I am lost near the metro.', 'en', [], ['orientation'], 'caution'],
  ['Coastal alarm', '我在海邊收到海嘯警報。', 'zh', ['tsunami'], ['immediate_safety','official_updates'], 'immediate'],
  ['Forecast for a trip', 'What is the typhoon forecast tomorrow?', 'en', ['typhoon'], ['official_updates'], 'information'],
  ['Torrential rain and rockfall', '豪雨，步道上有落石。', 'zh', ['typhoon','landslide'], ['immediate_safety'], 'immediate'],
  ['Bystander medical emergency', "My friend isn't breathing.", 'en', ['medical'], ['rescue'], 'immediate'],
  ['Injured resident', '鄰居胸痛，呼吸困難。', 'zh', ['medical'], ['rescue'], 'immediate'],
  ['Negated injury', 'No one is injured. Please text my mom.', 'en', [], ['family_contact'], 'caution'],
  ['Negation scoped to one clause', '沒有受傷，但是我受困了。', 'zh', ['trapped'], ['rescue'], 'immediate'],
  ['Preparedness', 'How should we prepare for an earthquake?', 'en', ['earthquake'], ['official_updates'], 'information'],
  ['News request', 'Any earthquake news in Hualien?', 'en', ['earthquake'], ['official_updates'], 'information'],
  ['Ambiguous distress', 'I am overwhelmed.', 'en', [], ['emotional_support','clarification'], 'caution'],
  ['International student check-in', 'I want to message my parents overseas.', 'en', [], ['family_contact'], 'caution'],
  ['Unknown input', '', 'zh', [], ['clarification'], 'caution'],
  ['New danger after quake', 'The shaking stopped, but I see smoke.', 'en', ['earthquake','fire'], ['immediate_safety'], 'immediate'],
  ['Aftershock', 'The building shook earlier, but the ground is shaking again.', 'en', ['earthquake'], ['immediate_safety'], 'immediate'],
  ['Uncertain trapped report', 'I am not sure if my neighbor is trapped.', 'en', ['trapped'], ['rescue'], 'immediate'],
  ['Lost property', 'I lost my phone on the trail.', 'en', [], ['clarification'], 'caution']
];
for (const [title,text,language,hazards,needs,urgency] of cases) {
  test(title, () => {
    const result = classify(text,language);
    assert.deepEqual(result.hazards.toSorted(), hazards.toSorted());
    for (const need of needs) assert.ok(result.needs.includes(need), need);
    assert.equal(result.urgency,urgency);
    assert.ok(result.steps.length);
    assert.equal(result.language,language);
    assert.equal(result.labels.hazards.length,result.hazards.length);
    if (language === 'zh') assert.match(result.steps[0], /[\u4e00-\u9fff]/u);
    if (urgency === 'immediate') assert.doesNotMatch(result.support, /breathe|呼吸練習/u);
  });
}

test('Earthquake safety precedes social actions and coastal evacuation', () => {
  const result = classify('The ground is shaking at the beach. I want to contact my family.');
  assert.match(result.steps[0], /shaking/u);
  assert.match(result.steps[1], /go inland or uphill/u);
  assert.match(result.steps.at(-1), /message/u);
  assert.ok(result.sources.every(s => s.url.startsWith('https://')));
});

test('New danger comes before post-quake recovery', () => {
  assert.match(classify('The building shook, but the kitchen is on fire.').steps[0], /smoke or fire/u);
});

test('Poster emergency keeps shaking and entrapment guidance together', () => {
  const result=classify('The building is shaking, and I am trapped');
  assert.equal(result.urgency,'immediate');
  assert.deepEqual(result.hazards,['earthquake','trapped']);
  assert.equal(result.clarification,null);
  assert.match(result.steps[0],/protect your head and neck/i);
  assert.match(result.steps[1],/call 119.*floor/i);
  assert.match(result.steps[2],/tap a wall or pipe/i);
  assert.doesNotMatch(result.steps.join(' '),/leave a damaged building/i);
});

test('Personal-safety handoff leads with the police contact', () => {
  const result=classify('Someone is following me','en',{personalSafety:true});
  assert.equal(result.urgency,'immediate');
  assert.equal(result.clarification,null);
  assert.match(result.steps[0],/call 110/i);
});

test('An active medical emergency overrides a request for updates', () => {
  assert.equal(classify("I can't breathe and need news about the smoke.").urgency, 'immediate');
});

test('A declined family check-in stays declined', () => {
  for (const text of ["Don't contact my parents. I am frightened.", '我很害怕，但不想聯絡家人。']) {
    const assessment = classify(text);
    assert.equal(createHandoff(assessment).interaction.familyDraftRequested, false);
    assert.ok(assessment.support);
  }
});

test('Negated distress triggers no emotional attribution', () => {
  for (const text of ['I am not scared. Can I message dad?', '我不害怕，我想聯絡家人。']) {
    const assessment = classify(text);
    assert.equal(assessment.support,'');
    assert.equal(assessment.needs.includes('emotional_support'),false);
  }
});

test('Handoff excludes raw text and private fields and preserves language, provenance, and human review', () => {
  const assessment = classify('The building is shaking. Text my sister Jo at 0912-123-456.');
  const evidence = {id:'demo-1', issuer:'Training fixture', area:null, headline:'Example only', url:'https://example.org/demo', issuedAt:null, fetchedAt:null, expiresAt:null, state:'demo', latitude:25.12};
  const handoff = createHandoff(assessment,[evidence]);
  assert.equal(handoff.interaction.delivery,'review_only');
  assert.equal(handoff.interaction.groundingRequiresUserSafetyConfirmation,true);
  assert.equal(handoff.interaction.safetyFirst,true);
  assert.equal(handoff.interaction.familyDraftRequested,true);
  assert.equal(handoff.rag.evidence[0].state,'demo');
  assert.doesNotMatch(JSON.stringify(handoff), /0912|Jo |latitude|25.12/);
  const schema = JSON.parse(readFileSync(new URL('../integration/handoff.schema.json',import.meta.url)));
  assert.deepEqual(Object.keys(handoff).sort(), schema.required.toSorted());
  assert.deepEqual(Object.keys(handoff.interaction).sort(),schema.properties.interaction.required.toSorted());
  assert.deepEqual(Object.keys(handoff.rag.evidence[0]).sort(),schema.$defs.evidence.required.toSorted());
  assert.deepEqual(Object.keys(prompts),['understand','guide','support','connect']);
});
