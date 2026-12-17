import test from 'node:test';
import assert from 'node:assert/strict';
import {promptFor,repeatedOutput} from '../assist.mjs';
import {shelterMap} from '../dist/map.mjs';
test('support requires a positive safety check and sends only the selected mood',()=>{
  const input={mode:'support',safe:false,mood:'lonely',language:'English',text:'private'};
  assert.equal(promptFor(input),null);
  assert.deepEqual(promptFor({...input,safe:true})[1],'I feel lonely.');
});
test('translation preserves the original as a separate user message',()=>{
  assert.equal(promptFor({mode:'translate',language:'தமிழ்',text:'119'} )[1],'119');
  assert.equal(promptFor({mode:'translate',language:'',text:'help'}),null);
});
test('Captain Cat follow-up uses server-classified guidance and rejects missing context',()=>{
  const input={mode:'chat',language:'English',reportLanguage:'en',report:'The building is shaking now and I am scared.',question:'What should I do first?',emotion:'Panic'};
  const prompt=promptFor(input);
  assert.equal(prompt[1],input.question);
  assert.match(prompt[0],/Drop|drop|Cover|cover/);
  assert.match(prompt[0],/possibleEmotionalTone/);
  assert.equal(promptFor({...input,report:''}),null);
  assert.equal(promptFor({...input,reportLanguage:'vi'}),null);
  assert.equal(promptFor({...input,question:'x'.repeat(1001)}),null);
  assert.equal(repeatedOutput('the you '.repeat(50)),true);
  assert.equal(repeatedOutput('Drop, cover, and hold until it stops.'),false);
});
test('offline map includes the shelter key, escapes names and omits the unrequested GPS marker',()=>{
  const svg=shelterMap([], [{row:['A&B','Taipei','Street',25,121]}],null);
  assert.match(svg,/A&amp;B/);assert.doesNotMatch(svg,/#bf4928/);assert.match(svg,/opening status unverified/);
});
