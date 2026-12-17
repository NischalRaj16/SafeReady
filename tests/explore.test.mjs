import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { aqiBand, beaufort, buildItinerary, conditions, describeSky, metricTiles, nearbyOfficial, nearestCity, verifiedBadge, rain24Band, rainBand, rainSummary, risks, uvBand, weatherAdvice } from '../dist/explore.mjs';

import { recommendedNear } from '../dist/explore.mjs';
import { transportFor } from '../dist/transport.mjs';

test('guide-book picks have photos, intros in three languages, and closed places are left out', async () => {
  const atlas = JSON.parse(await readFile(new URL('../dist/assets/attractions.json', import.meta.url)));
  const guide = atlas.places.filter(p => p.guide);
  assert.ok(guide.length >= 35);
  assert.ok(guide.every(p => p.about.length === 3 && p.official));
  assert.ok(atlas.places.filter(p => p.photo).every(p => p.photo.startsWith('https://')));
  const near = recommendedNear(atlas.places, { lat: 24.16, lon: 121.62 });
  assert.ok(near.length >= 4 && near.every(x => !x.place.verified || x.place.verified.status === 1), 'Taroko and Baiyang (closed) are not recommended');
  assert.equal(transportFor('taipei', 'vi').links[0][0], 'Taipei Metro');
  assert.ok(transportFor('tainan', 'en').items.some(([h]) => h.includes('No metro')));
});

const atlas = JSON.parse(await readFile(new URL('../dist/assets/attractions.json', import.meta.url)));
const cityPlaces = id => atlas.places.filter(p => p.city === id);

test('Beaufort, UV, AQI and rain bands match the published scales', () => {
  assert.deepEqual([0, 3, 10, 25, 49, 50, 120].map(beaufort), [0, 1, 2, 4, 6, 7, 12]);
  assert.deepEqual([1, 3, 6, 8, 11].map(uvBand), [0, 1, 2, 3, 4]);
  assert.deepEqual([50, 51, 101, 151, 201, 301].map(aqiBand), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual([0, 0.2, 10, 40, 100].map(rainBand), [0, 1, 2, 3, 4]);
  assert.deepEqual([0, 5, 20, 80, 200].map(rain24Band), [0, 1, 2, 3, 4]);
});

test('rain totals add the hours ending now and the next three hours', () => {
  const times = Array.from({ length: 30 }, (_, h) => `2026-12-${h < 24 ? '09' : '10'}T${String(h % 24).padStart(2, '0')}:00`);
  const amounts = times.map((_, i) => i);
  const r = rainSummary(times, amounts, '2026-12-10T01:15');
  assert.deepEqual(r, { lastHour: 25, past24: amounts.slice(2, 26).reduce((a, b) => a + b), next3: 26 + 27 + 28 });
  assert.equal(rainSummary(times, amounts, '2027-01-01T00:00'), null);
});

test('dangerous weather raises a risk prompt and poor air keeps plans indoors', () => {
  const calm = { code: 1, max: 25, min: 18, rain: 10, total: 0, uv: 5, wind: 12 };
  assert.deepEqual(risks(calm, { aqi: 40, rainNow: { lastHour: 0, past24: 0 } }), []);
  assert.deepEqual(risks({ ...calm, code: 95, total: 120, wind: 55 }, { aqi: 180 }), ['storm', 'rain', 'wind', 'air']);
  assert.deepEqual(risks(calm, { rainNow: { lastHour: 45, past24: 50 } }), ['rain']);
  const smoggy = buildItinerary(cityPlaces('taichung'), { ...calm, aqi: 160 }, { length: 'half' });
  assert.ok(smoggy.every(s => s.place.kind !== 'outdoor'));
  assert.ok(weatherAdvice({ ...calm, aqi: 160 }, 'vi').tips.some(t => /khẩu trang/.test(t)));
});

test('today shows six tiles and later days show forecast totals', () => {
  const day = { code: 63, max: 22, min: 18, rain: 90, total: 30, uv: 6, wind: 30, aqi: 60 };
  const now = { wind: 10, uv: 2, aqi: 60, pm25: 14, rainNow: { lastHour: 1.2, past24: 18, next3: 4 } };
  const today = metricTiles(day, now, 'zh');
  assert.equal(today.match(/class="metric /g).length, 6);
  assert.match(today, /2 級 · 輕風/);
  assert.match(today, /普通/);
  const later = metricTiles(day, null);
  assert.equal(later.match(/class="metric /g).length, 3);
  assert.match(later, /Expected rain/);
});

const nice = { code: 1, max: 25, min: 18, rain: 10, uv: 5, wind: 12 };
const rainy = { code: 63, max: 22, min: 18, rain: 90, uv: 2, wind: 20 };
const hot = { code: 0, max: 35, min: 27, rain: 5, uv: 10, wind: 8 };
const storm = { code: 95, max: 27, min: 23, rain: 80, uv: 3, wind: 30 };

test('every city has places for each part of the day', () => {
  for (const city of atlas.cities) {
    const places = cityPlaces(city.id);
    assert.ok(places.length >= 3, city.id);
    assert.ok(places.some(p => p.time !== 'evening'), city.id);
    for (const p of places) {
      assert.ok(['indoor', 'outdoor', 'mixed'].includes(p.kind) && ['day', 'evening', 'any'].includes(p.time), p.name[0]);
      assert.ok(p.lat > 21.8 && p.lat < 25.4 && p.lon > 119.9 && p.lon < 122.1, p.name[0]);
      assert.ok(p.name[0] && p.name[1] && p.about[0] && p.about[1]);
    }
  }
});

test('the nearest city is chosen from the device location', () => {
  assert.equal(nearestCity(atlas.cities, 25.033, 121.389).city.id, 'newtaipei');
  assert.equal(nearestCity(atlas.cities, 22.62, 120.29).city.id, 'kaohsiung');
});

test('rain favours indoor stops and storms remove outdoor places', () => {
  const wet = buildItinerary(cityPlaces('taipei'), rainy, { length: 'half' });
  assert.equal(wet.length, 2);
  assert.ok(wet.every(s => s.place.kind === 'indoor'));
  const stormy = buildItinerary(cityPlaces('taipei'), storm);
  assert.ok(stormy.every(s => s.place.kind !== 'outdoor'));
  assert.ok(conditions(storm).storm && !conditions(storm).wet);
});

test('heat keeps the afternoon indoors and evening stops suit the evening', () => {
  const plan = buildItinerary(cityPlaces('taichung'), hot);
  assert.deepEqual(plan.map(s => s.slot), ['morning', 'afternoon', 'evening']);
  assert.equal(plan.find(s => s.slot === 'afternoon').place.kind, 'indoor');
  assert.ok(plan.find(s => s.slot === 'evening').place.time !== 'day');
  assert.equal(new Set(plan.map(s => s.place)).size, plan.length);
});

test('a plan still works without weather', () => {
  assert.equal(buildItinerary(cityPlaces('tainan'), null).length, 3);
  assert.match(weatherAdvice(null).headline, /can’t see the sky/);
});

test('Captain Cat advice reacts to the forecast in each language', () => {
  assert.match(weatherAdvice(nice).headline, /Lovely weather/);
  assert.ok(weatherAdvice(rainy).tips.some(t => /umbrella/.test(t)));
  const heat = weatherAdvice(hot, 'vi');
  assert.ok(heat.tips.some(t => /UV/.test(t)) && heat.tips.some(t => /nước/.test(t)));
  assert.match(weatherAdvice(storm, 'zh').headline, /雷雨/);
  assert.equal(describeSky(63, 'zh').label, '下雨');
});

test('official attraction data is current, operating and inside Taiwan', async () => {
  const official = JSON.parse(await readFile(new URL('../dist/assets/attractions-official.json', import.meta.url)));
  assert.ok(official.rows.length > 3000);
  assert.match(official.dataset, /data\.gov\.tw\/dataset\/7777/);
  for (const r of official.rows) {
    assert.equal(r.length, 12);  // ... url, official English name, romanised name ('' when not available)
    assert.equal(typeof r[10], 'string');
    assert.equal(typeof r[11], 'string');
    assert.ok(r[4] > 21.8 && r[4] < 26.5 && r[5] > 118 && r[5] < 122.2, r[1]);
    assert.ok(['indoor', 'outdoor', 'mixed'].includes(r[6]), r[1]);
  }
  const near = nearbyOfficial(official.rows, { lat: 25.0340, lon: 121.5645 }, { limit: 5 });
  assert.equal(near.length, 5);
  assert.ok(near.every((x, i) => !i || x.km >= near[i - 1].km) && near[0].km < 1);
  assert.ok(nearbyOfficial(official.rows, { lat: 25, lon: 121.5 }, { query: '台北101' }).some(x => x.row[1].includes('101')));
  assert.ok(nearbyOfficial(official.rows, { lat: 25, lon: 121.5 }, { filter: 'outdoor' }).every(x => x.row[6] === 'outdoor'));
});

test('picks show their official status and closed places stay out of plans', () => {
  const verified = atlas.places.filter(p => p.verified);
  assert.ok(verified.length >= 30);
  const taroko = atlas.places.find(p => p.name[0] === 'Taroko Gorge');
  assert.notEqual(taroko.verified.status, 1);
  assert.match(verifiedBadge(taroko), /not operating normally/);
  assert.match(verifiedBadge(atlas.places.find(p => !p.verified)), /Not in the official list/);
  for (const day of [null, { code: 0, max: 24, min: 18, rain: 0, total: 0, uv: 4, wind: 8 }])
    assert.ok(buildItinerary(cityPlaces('hualien'), day).every(s => s.place !== taroko));
});