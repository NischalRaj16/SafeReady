import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import http from 'node:http';
import vm from 'node:vm';
import { server } from '../server.mjs';
import { distanceKm,searchShelters } from '../dist/shelters.mjs';

let base;
before(async()=>{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  base='http://127.0.0.1:'+server.address().port+'/';
});
after(()=>new Promise(resolve=>server.close(resolve)));

test('all offline assets are served with a body and browser-compatible module types',async()=>{
  const events={};let resources=[];
  const cache={addAll:async requests=>{resources=requests.map(r=>r.url);}};
  const worker=new vm.Script(await readFile(new URL('../dist/sw.js',import.meta.url),'utf8'));
  worker.runInNewContext({URL,Request:class{constructor(url){this.url=new URL(url,base).href;}},
    self:{registration:{scope:base},addEventListener:(k,v)=>events[k]=v,skipWaiting:async()=>{}},
    caches:{open:async()=>cache}});
  let install;events.install({waitUntil:p=>{install=p;}});await install;
  assert.ok(resources.includes(base+'assets/shelters.json'));
  assert.ok(!resources.some(p=>p.includes('/api/')));
  for(const url of resources){
    const res=await fetch(url);assert.equal(res.status,200,url);
    if(url.endsWith('.mjs'))assert.match(res.headers.get('content-type'),/javascript/);
    assert.ok((await res.arrayBuffer()).byteLength>0);
  }
  events.fetch({request:new Request(base+'api/updates'),respondWith:()=>assert.fail('live API entered shell cache')});
  events.fetch({request:new Request(base+'api/account/status'),respondWith:()=>assert.fail('account API entered shell cache')});
});
test('the HTTP entry point serves the app and keeps integration source outside the public directory',async()=>{
  const home=await fetch(base);assert.match(await home.text(),/app\.mjs/);
  assert.equal((await fetch(base+'integration/handoff.mjs')).status,404);
  assert.equal((await fetch(base,{method:'POST'})).status,405);
  assert.equal(await (await fetch(base,{method:'HEAD'})).text(),'');
});
test('rejects untrusted Host headers to reduce DNS rebinding exposure',async()=>{
  const status=await new Promise((resolve,reject)=>{
    http.get(base,{headers:{Host:'attacker.example'}},res=>{res.resume();resolve(res.statusCode);}).on('error',reject);
  });
  assert.equal(status,403);
});
test('shelter directory filters city aliases, traditional names and sorts by straight-line distance',async()=>{
  const rows=JSON.parse(await readFile(new URL('../dist/assets/shelters.json',import.meta.url)));
  assert.ok(rows.length>4000);
  assert.ok(rows.every(r=>r.length===5&&typeof r[0]==='string'&&Number.isFinite(r[3])&&Number.isFinite(r[4])));
  const found=searchShelters(rows,'Taipei',{latitude:25.04,longitude:121.53});
  assert.ok(found.length>10 && found[0].km<10);
  assert.ok(found.every((item,i)=>!i||item.km>=found[i-1].km));
  assert.equal(found.length,searchShelters(rows,'台北').length);
  assert.equal(distanceKm(25,121,25,121),0);
  assert.equal(searchShelters(rows,'nonsense').length,0);
});
test('the help page has one chat, not a floating copy of itself',async()=>{
  const app=await readFile(new URL('../dist/app.mjs',import.meta.url),'utf8');
  // The floating safety popup was a second copy of this whole page - its own report box,
  // its own Get steps button, its own question box - stacked on top of the real one.
  // The inline Captain Cat panel replaces it.
  assert.doesNotMatch(app,/mountCatPopup/,'the floating safety popup is no longer mounted');
  assert.doesNotMatch(app,/from '\.\/cat-popup\.mjs'/,'nor imported, so nothing is left dangling');
  assert.match(app,/guideHost\.hidden=true;/,'its host stays hidden');
  assert.match(app,/stopGuideChat=mountChat\(chatHost,lang,/,'the inline panel is what the page uses');
  assert.match(app,/root\.style\.display=onGuide\?'none':'';/,'and the mental-health button still steps aside here');
});
test('the version shown in the footer matches the cache the service worker fills',async()=>{
  const [html,worker]=await Promise.all([
    readFile(new URL('../dist/index.html',import.meta.url),'utf8'),
    readFile(new URL('../dist/sw.js',import.meta.url),'utf8')
  ]);
  const shown=html.match(/SafeReady Taiwan · v(\d+)/)?.[1];
  const cached=worker.match(/safeready-tw-v(\d+)/)?.[1];
  assert.ok(shown,'the footer states a version');
  assert.equal(shown,cached,'a reviewer reading the footer sees the build that is actually cached');
});

// The hosted build has no Ollama, so offering it could only ever fail, and the request
// then fell back to keyword rules whose reply was presented as an AI answer.
test('a service that cannot be reached is not offered, and a saved-guidance reply says so', async () => {
  const [app, popup, assist] = await Promise.all([
    readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../dist/cat-popup.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../assist.mjs', import.meta.url), 'utf8')]);

  // The guide page no longer declares its own service list - the chat panel owns it now.
  assert.doesNotMatch(app, /<option value="local">/, 'the guide page declares no service list of its own');
  const offers = popup.match(/<option value="local">/g) || [];
  assert.equal(offers.length, 1, 'the popup declares the local option exactly once');
  assert.match(popup, /reachable\.localAi\s*\?\s*['"`]<option value="local">/, 'and offers it only when it is reachable');
  assert.match(popup, /savedGuidanceLabel\(lang\)/, 'the popup names a saved-guidance reply for what it is');
  assert.ok(!/Local Ollama is used for AI replies/.test(popup), 'and no longer promises Ollama regardless');

  // The server is what decides, so it has to report it.
  assert.match(assist, /if\(req\.method==='GET'\)\{/, 'the server answers a capability probe');
  assert.match(assist, /localAi=Boolean\(\(await localModels\(\)\)\.length\)/, 'and reports local availability from a real check');

  const dead = app.match(/cat-memory/g);
  assert.equal(dead, null, 'the memory checkbox that was never read is gone');
});

test('the guide page reads emotion in every language, not English only', async () => {
  const app = await readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8');

  assert.doesNotMatch(app, /lang!=='en'\|\|reported/,
    'the server call is no longer gated to English');
  assert.match(app, /if\(reported\)return;/,
    'but keyword matches still short-circuit it');

  const call = app.match(/fetch\('\/api\/emotion'[^;]*/)[0];
  assert.match(call, /language:lang==='zh'\?'zh':lang==='vi'\?'vi':'en'/,
    'and it sends the page language');
  assert.doesNotMatch(call, /localOnly/,
    'without forcing keyword-only inference');

  assert.match(app, /if\(model!=='rule-fallback'\)triage\?\.update\(emotion\)/,
    'a fallback label still never drives triage');
});

test('the follow-up about the steps lives in the one chat, not a second box', async () => {
  const app = await readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8');
  const chat = await readFile(new URL('../dist/captain-chat.mjs', import.meta.url), 'utf8');

  // The separate Ask box and its handler are gone, with nothing left dangling.
  for (const id of ['cat-question', 'cat-send', 'cat-provider', 'cat-answer'])
    assert.ok(!app.includes(id), `the ${id} box is gone`);

  // The report is handed to the chat instead, so a follow-up is grounded in those steps.
  assert.match(app, /report:result\?\(activeQuick\?\.input\|\|draft\):''/, 'the report reaches the chat only once steps exist');
  assert.match(chat, /if \(typeof grounding === 'string' && grounding\.trim\(\)\) return answerGrounded\(grounding, message, pending\);/,
    'and the chat answers it against that report');
  assert.match(chat, /mode: 'chat', provider: brain/, 'through the grounded chat mode');

  // It must not jump the safety checks: grounding is read after them.
  const groundedAt = chat.indexOf('return answerGrounded(grounding');
  for (const earlier of ["if (request.personal) { personalCard(); return; }", "if (request.danger) { dangerCard(); return; }", 'awaitingUrgency = { message'])
    assert.ok(chat.indexOf(earlier) < groundedAt, `${earlier.slice(0, 28)} is still checked first`);

  // And a provider failure says the saved steps still stand, in all three languages.
  assert.ok(chat.split('savedOnly:').length - 1 >= 3, 'the fallback line is localized');
});

test('the I feel good chat panel is mounted on I need help too', async () => {
  const app = await readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8');
  const explore = await readFile(new URL('../dist/explore.mjs', import.meta.url), 'utf8');

  // Same mountChat the Explore page uses, now with a host on the guide page.
  assert.match(explore, /mountChat\(outer\.querySelector\('#ex-chat'\)/, 'Explore mounts it');
  assert.match(app, /<section class="card" id="guide-chat"><\/section>/, 'the guide page has a host for it');
  assert.match(app, /stopGuideChat=mountChat\(chatHost,lang,/, 'and mounts the same panel, in the page language');
  assert.match(app, /dispose=\(\)=>\{stopVoice\(\);stopDialer\(\);stopGuideChat\(\);\}/, 'and tears it down with the page');

  // Safety steps must not sit below an AI panel.
  const form = app.indexOf('id="situation-form"');
  const result = app.indexOf('<div id="result"></div>');
  const chat = app.indexOf('id="guide-chat"');
  assert.ok(form < result && result < chat, 'the form and the saved steps come before the chat');

  // One conversation per page: the floating button hides where the panel is inline.
  // Hidden by route via CSS, not a DOM lookup: the button is mounted into
  // #cat-popup-root after render() runs, so looking it up there finds nothing.
  assert.match(app, /document\.body\.dataset\.route=page;/, 'render marks the route on body');
  const renderStart = app.indexOf('function render()');
  assert.ok(app.indexOf('document.body.dataset.route=page;') > renderStart, 'inside render');
  assert.doesNotMatch(app, /getElementById\('chat-fab'\)/, 'and never by looking the button up');
  assert.match(app, /if\(route\(\)==='guide'\)window\.__closeCaptainChat\?\.\(\);/, 'with the popup closed as before');
});

test('the floating chat button is hidden by route, in CSS', async () => {
  const css = await readFile(new URL('../dist/style.css', import.meta.url), 'utf8');
  assert.match(css, /body\[data-route="guide"\] \.chat-fab \{ display: none !important; \}/,
    'the rule exists and is scoped to the help page only');
});

test('every versioned asset the page requests is the one the service worker caches', async () => {
  const index = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
  const sw = await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8');

  // The fetch handler matches on the full href including the query string, so a page
  // asking for style.css?v=71 while the cache holds ?v=51 simply misses the cache and
  // falls through to a network that is not there when offline.
  const wanted = [...index.matchAll(/\.\/([A-Za-z0-9_.-]+\?v=\d+)/g)].map(m => m[1]);
  assert.ok(wanted.length >= 2, 'the page requests versioned assets');
  for (const asset of wanted)
    assert.ok(sw.includes(asset), `the service worker precaches the exact URL ${asset}`);
});
