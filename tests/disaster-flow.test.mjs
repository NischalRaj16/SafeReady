import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { parseNcdrFeed, countiesIn, countyFromArea, levelOf, hazardOf, explain, parseTaiwanTime, alertsFor, COUNTIES } from '../dist/area-alerts.mjs';
import { assess, emergencyCardText, directionsUrl, searchUrl, nearestShelters, findSuspectShelters, fullAddress, distanceKm, bearingDegrees } from '../dist/disaster-flow.mjs';
import { distanceKm as shelterDistance, bearingDegrees as shelterBearing } from '../dist/shelters.mjs';
import { createAlertsHandler } from '../alerts.mjs';
import { classify } from '../dist/engine.mjs';

const entry = ({ id, category, author = '中央氣象署', updated, msgType = 'Update', expires = '2026/12/19 下午 11:00:00', summary, href, status = 'Actual' }) =>
  `<entry><id>${id}</id><title>${category}</title><updated>${updated}</updated><author><name>${author}</name></author>` +
  `<link rel="alternate" href="${href || 'https://alerts.ncdr.nat.gov.tw/Capstorage/x/' + id + '.cap'}" /><summary type="html">${summary}</summary>` +
  `<category term="${category}" /><cap:status>${status}</cap:status><cap:msgType>${msgType}</cap:msgType><cap:expires>${expires}</cap:expires></entry>`;
const feed = entries => `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:cap="urn:oasis:names:tc:emergency:cap:1.1">${entries.join('')}</feed>`;
const NOW = Date.parse('2026-12-18T20:20:00+08:00');

// Modelled on the NCDR feed of 18 December 2026.
const sample = feed([
  entry({ id: 'wind-2', category: '強風', updated: '2026-12-18T16:34:48+08:00', summary: '東北風偏強，18日下午至19日晚上新北市、新竹市、澎湖縣局部地區有平均風6級以上或陣風8級以上發生的機率(黃色燈號)，請注意。' }),
  entry({ id: 'wind-1', category: '強風', updated: '2026-12-18T10:33:42+08:00', summary: '東北風偏強，18日上午至19日晚上新北市、桃園市局部地區有強風。' }),
  entry({ id: 'rain-cancel', category: '降雨', msgType: 'Cancel', updated: '2026-12-18T10:16:33+08:00', expires: '2026/12/18 上午 10:27:00', summary: '由於降雨趨於緩和，故解除大雨特報。' }),
  entry({ id: 'rain-1', category: '降雨', updated: '2026-12-18T05:29:11+08:00', expires: '2026/12/18 下午 11:00:00', summary: '今(18)日新北、宜蘭地區及臺北山區有局部大雨發生的機率。' }),
  entry({ id: 'road-1', category: '道路封閉', author: '交通部公路局', updated: '2026-12-18T20:13:21+08:00', expires: '2026/12/19 上午 03:00:00', summary: '南投縣 仁愛鄉 台14甲線 20K+500。受損狀況/管制原因: 事故佔用雙向車道，無法通行。' }),
  entry({ id: 'flood-old', category: '淹水', author: '水利署', updated: '2026-12-12T12:58:00+08:00', expires: '2026/12/12 下午 02:08:00', summary: '水利署訊宜蘭縣五結鄉淹水二級警戒' }),
  entry({ id: 'flood-now', category: '淹水', author: '水利署', updated: '2026-12-18T19:00:00+08:00', expires: '2026/12/18 下午 11:00:00', summary: '水利署訊宜蘭縣壯圍鄉淹水一級警戒' }),
  entry({ id: 'flood-other', category: '淹水', author: '水利署', updated: '2026-12-18T19:30:00+08:00', msgType: 'Cancel', expires: '2026/12/18 下午 11:00:00', summary: '水利署訊大福站已無警戒 (宜蘭縣五結鄉)' }),
  entry({ id: 'test-msg', category: '地震', status: 'Exercise', updated: '2026-12-18T19:00:00+08:00', summary: '演練 花蓮縣 震度6級' }),
  entry({ id: 'bad-link', category: '濃霧', updated: '2026-12-18T18:00:00+08:00', href: 'https://example.com/phish', summary: '金門縣、馬祖地區有濃霧。' })
]);

test('the alert feed keeps only active, current, real alerts', () => {
  const alerts = parseNcdrFeed(sample, NOW);
  const ids = alerts.map(a => a.id);
  assert.ok(ids.includes('wind-2'), 'the newest wind update is kept');
  assert.ok(!ids.includes('wind-1'), 'an older update of the same warning is replaced');
  assert.ok(!ids.includes('rain-1') && !ids.includes('rain-cancel'), 'a cancelled warning disappears');
  assert.ok(ids.includes('road-1') && ids.includes('flood-now'), 'separate events stay separate');
  assert.ok(!ids.includes('flood-old'), 'expired alerts are dropped');
  assert.ok(!ids.includes('test-msg'), 'exercises are not shown as real alerts');
  assert.equal(alerts.find(a => a.id === 'bad-link').url, 'https://alerts.ncdr.nat.gov.tw/', 'links outside NCDR are not passed on');
  assert.equal(alerts[0].level, 'act', 'the most urgent alert comes first');
  assert.deepEqual(alertsFor(alerts, '宜蘭縣').map(a => a.id), ['flood-now']);
  assert.deepEqual(alertsFor(alerts, '連江縣').map(a => a.id), ['bad-link'], 'Matsu belongs to Lienchiang County');
  assert.throws(() => parseNcdrFeed('<html>busy</html>', NOW));
});

test('county matching follows the way bulletins name places', () => {
  assert.deepEqual(countiesIn('臺北山區有局部大雨'), ['臺北市']);
  assert.deepEqual(countiesIn('新北市局部地區'), ['新北市']);
  assert.deepEqual(countiesIn('新竹地區'), ['新竹市', '新竹縣']);
  assert.deepEqual(countiesIn('新竹市有強風'), ['新竹市']);
  assert.deepEqual(countiesIn('台東縣(含綠島)'), ['臺東縣']);
  assert.equal(countiesIn('全臺各地').length, COUNTIES.length);
  assert.equal(countyFromArea('桃園市復興區'), '桃園市');
});

test('levels, hazards and explanations', () => {
  assert.equal(levelOf('降雨', '有局部大雨'), 'watch');
  assert.equal(levelOf('降雨', '有豪雨'), 'prepare');
  assert.equal(levelOf('降雨', '有大豪雨'), 'act');
  assert.equal(levelOf('颱風', '海上颱風警報'), 'prepare');
  assert.equal(levelOf('颱風', '海上陸上颱風警報'), 'act');
  assert.equal(levelOf('地震', '最大震度花蓮縣5級'), 'act');
  assert.equal(levelOf('海嘯', ''), 'act');
  assert.equal(hazardOf('淹水感測'), 'flood');
  for (const category of ['降雨', '強風', '颱風', '淹水', '土石流', '地震', '海嘯', '道路封閉', '停班停課', '其他']) {
    for (const lang of ['en', 'vi']) {
      const { what, todo } = explain({ category }, lang);
      assert.ok(what && todo, `${category} ${lang}`);
    }
  }
  assert.equal(new Date(parseTaiwanTime('2026/12/19 下午 11:00:00')).toISOString(), '2026-12-19T15:00:00.000Z');
  assert.equal(new Date(parseTaiwanTime('2026/12/19 上午 12:30:00')).toISOString(), '2026-12-18T16:30:00.000Z');
});

test('danger and stress are judged separately', () => {
  const flood = classify('The street is flooding and water is rising around me.', 'en');
  assert.equal(assess(flood, 'Calm').mode, 'danger');
  assert.equal(assess(flood, 'Panic').mode, 'danger', 'danger always comes first');
  const rain = classify('There is heavy rain outside.', 'en');
  assert.equal(assess(rain, 'Panic').mode, 'panic');
  assert.equal(assess(rain, 'anxiety').stress, 'high');
  assert.equal(assess(rain, '').mode, 'calm');
  assert.equal(assess(rain, 'Sadness').mode, 'calm');
});

test('the alert hand-off phrases lead the field guide to the right hazard', () => {
  assert.ok(classify('I need help. Flooding where I am.', 'en').hazards.includes('flood'));
  assert.ok(classify('I need help. Heavy rain where I am.', 'en').hazards.includes('typhoon'));
  assert.ok(classify('I need help. Tsunami warning where I am.', 'en').hazards.includes('tsunami'));
});

test('the 119 card is written in Chinese with an English gloss', () => {
  const lines = emergencyCardText({ hazards: ['earthquake', 'trapped'], people: 4, hurt: 'yes', place: 'GPS 25.03300, 121.56540' });
  const zh = lines.map(([cn]) => cn).join('');
  assert.match(zh, /我需要緊急救援/);
  assert.match(zh, /地震、有人受困/);
  assert.match(zh, /4 人以上/);
  assert.match(zh, /有人受傷/);
  assert.match(zh, /GPS 25\.03300/);
  assert.ok(lines.every(([cn, en]) => cn && en));
  assert.match(emergencyCardText({ police: true })[0][0], /警察/);
});

test('shelter directions and distances', async () => {
  assert.equal(directionsUrl(25.0339, 121.5645), 'https://www.google.com/maps/dir/?api=1&destination=25.033900,121.564500&travelmode=walking');
  assert.equal(distanceKm(25, 121, 25.1, 121.2), shelterDistance(25, 121, 25.1, 121.2));
  assert.equal(bearingDegrees(25, 121, 25.1, 121.2), shelterBearing(25, 121, 25.1, 121.2));
  const rows = JSON.parse(await readFile(new URL('../dist/assets/shelters.json', import.meta.url), 'utf8'));
  const [first] = nearestShelters(rows, 25.0339, 121.5645, 3);
  assert.ok(first.km < 2, 'a listed shelter is near Taipei 101');
  assert.equal(countyFromArea(first.row[1]), '臺北市');
});

test('shelters whose map point contradicts their address are not offered as the nearest', async () => {
  const rows = JSON.parse(await readFile(new URL('../dist/assets/shelters.json', import.meta.url), 'utf8'));
  const suspect = findSuspectShelters(rows);
  const flagged = name => rows.filter(r => r[0].includes(name)).some(r => suspect.has(`${r[0]}|${r[1]}|${r[3]},${r[4]}`));
  assert.ok(flagged('汕尾國民小學'), 'a Kaohsiung school placed in Taipei');
  assert.ok(flagged('綺湖社區活動中心'), 'a Yunlin site on a point shared with other counties');
  assert.ok(!flagged('建成國中') && !flagged('幸安國小'), 'ordinary Taipei schools stay');
  assert.ok(suspect.size < rows.length * 0.02, `only a small share is flagged (${suspect.size})`);
  const nearStation = nearestShelters(rows, 25.0478, 121.517, 5, suspect).map(n => n.row[1]);
  assert.ok(nearStation.every(area => area.startsWith('臺北市')), nearStation.join(','));
  assert.equal(fullAddress(['x', '臺北市大同區', '臺北市大同區長安西路37之1號']), '臺北市大同區長安西路37之1號');
  assert.equal(fullAddress(['x', '臺北市萬華區', '萬華區中華路1段66號']), '臺北市萬華區中華路1段66號');
  assert.equal(fullAddress(['x', '新竹縣', '']), '新竹縣');
  assert.match(searchUrl(['五峰活動中心', '新竹縣', '']), /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
});

test('the alerts endpoint shares one upstream request and reports outages', async () => {
  let calls = 0, up = true;
  const fetcher = async () => { calls++; return up ? new Response(sample) : new Response('busy', { status: 429 }); };
  let now = NOW;
  const handler = createAlertsHandler({ fetcher, clock: () => now });
  const server = http.createServer(async (req, res) => { if (!(await handler(req, res))) res.writeHead(404).end(); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/api/alerts`;
  try {
    const first = await (await fetch(url)).json();
    await fetch(url);
    assert.equal(first.state, 'ok');
    assert.equal(calls, 1, 'a second visitor within 3 minutes reuses the copy');
    up = false; now += 4 * 60_000;
    const stale = await (await fetch(url)).json();
    assert.equal(stale.state, 'ok', 'the last good copy is kept during a short outage');
    assert.equal(stale.fetchedAt, first.fetchedAt, 'and it keeps its original time');
    assert.equal((await fetch(url, { method: 'POST' })).status, 405);
    const fresh = createAlertsHandler({ fetcher, clock: () => now });
    const server2 = http.createServer(async (req, res) => { await fresh(req, res); });
    await new Promise(r => server2.listen(0, '127.0.0.1', r));
    const down = await (await fetch(`http://127.0.0.1:${server2.address().port}/api/alerts`)).json();
    server2.close();
    assert.equal(down.state, 'unavailable');
    assert.deepEqual(down.alerts, []);
  } finally { server.close(); }
});

test('the pipeline is wired in, routed and cached offline', async () => {
  const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
  const [app, worker, index, server, shelters, maps] = await Promise.all(['dist/app.mjs', 'dist/sw.js', 'dist/index.html', 'server.mjs', 'dist/shelters.mjs', 'dist/maps.mjs'].map(read));
  assert.match(app, /mountAreaAlerts\(\$\('#area-alerts'\)/);
  assert.match(app, /triage=mountTriage\(/);
  assert.match(app, /mountSafePlaces\(/);
  assert.match(app, /if\(model!=='rule-fallback'\)triage\?\.update\(emotion\)/, 'hazard words alone do not count as panic');
  assert.match(index, /id="area-alerts"/);
  assert.ok(worker.includes("'./disaster-flow.mjs'") && worker.includes("'./area-alerts.mjs'"));
  assert.ok(server.indexOf('handleAlerts(req,res)') > 0 && server.indexOf('handleAlerts(req,res)') < server.indexOf('handleFeed(req,res)'));
  assert.match(shelters, /shelterActions\(row,lang\)/);
  assert.match(maps, /shelterActions\(r,lang\)/);
  const version = worker.match(/safeready-tw-v(\d+)/)[1];
  assert.ok(index.includes(`app.mjs?v=${version}`) && index.includes(`SafeReady Taiwan · v${version}`));
});
