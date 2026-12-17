import test from 'node:test';
import assert from 'node:assert/strict';
import { collectFeeds, parseBulletins, parseQuakes } from '../feed.mjs';
import { mountAlertWatch, newBulletins } from '../dist/updates.mjs';

function rss(title,url,date = '2026-10-10T08:00:00+08:00') {
  return '<rss><channel><item><title><![CDATA[' + title + ']]></title><link>' + url +
    '</link><pubDate>' + date + '</pubDate></item></channel></rss>';
}
const quake = {type:'FeatureCollection',features:[{properties:{title:'Fixture event near Hualien, Taiwan',time:1,
  url:'https://earthquake.usgs.gov/earthquakes/eventpage/test'}}]};

test('CWA publication time retains the offset and source wording', () => {
  const [item] = parseBulletins(rss('Fixture &amp; test','https://www.cwa.gov.tw/','2026/10/10 08:00:00'),'cwa');
  assert.equal(item.issuedAt,'2026-10-10T00:00:00.000Z');
  assert.equal(item.title,'Fixture & test');
});
test('CNA requires a Taiwan location and disaster word; foreign incidents, drills and unrelated stories are excluded', () => {
  for (const title of ['台北火災','雲林虎尾住宅火警','永和公寓火警']) {
    assert.equal(parseBulletins(rss(title,'https://www.cna.com.tw/news/'),'cna').length,1,title);
  }
  for (const title of ['花蓮地震演練','台灣派隊赴日本地震災區','海外地震','地震','台北書展開幕']) {
    assert.equal(parseBulletins(rss(title,'https://www.cna.com.tw/news/'),'cna').length,0,title);
  }
});
test('unexpected publisher and changed payload are unavailable', () => {
  assert.throws(() => parseBulletins(rss('news','https://cwa.gov.tw.example.org/'),'cwa'));
  assert.throws(() => parseBulletins('<html/>','cwa'));
  assert.throws(() => parseBulletins(rss('news','https://www.cwa.gov.tw/','bad'),'cwa'));
});
test('empty valid feed is distinct from failure', () => {
  assert.deepEqual(parseBulletins('<rss><channel></channel></rss>','cwa'),[]);
});
test('USGS earthquake timestamps refer to the event', () => {
  assert.equal(parseQuakes(quake)[0].issuedAt,'1970-01-01T00:00:00.001Z');
  assert.equal(parseQuakes({type:'FeatureCollection',features:[{properties:{title:'M 4.3 - Yonakuni, Japan'}}]}).length,0);
  assert.throws(() => parseQuakes({features:[]}));
});

test('watch announces only new, recent CWA records from a recent successful fetch', () => {
  const now = Date.parse('2026-12-03T06:00:00Z');
  const stamp = ms => new Date(now + ms).toISOString();
  const item = {title:'發布強風特報',url:'https://www.cwa.gov.tw/V8/C/',issuedAt:stamp(-30000)};
  const record = {id:'cwa',state:'ok',fetchedAt:stamp(-2000),items:[item,{...item}]};
  assert.deepEqual(newBulletins(record,now - 60000,[],now),[item]);
  assert.deepEqual(newBulletins(record,now - 60000,[item.issuedAt+'|'+item.title+'|'+item.url],now),[]);
  for (const patch of [
    {state:'unavailable'}, {id:'cna'}, {fetchedAt:stamp(-130000)}, {fetchedAt:stamp(60000)},
    {items:[{...item,issuedAt:stamp(10000)}]}, {items:[{...item,issuedAt:stamp(-3600000)}]},
    {items:[{...item,title:'海嘯測試'}]}, {items:[{...item,title:'目前無警特報'}]}
  ]) {
    assert.deepEqual(newBulletins({...record,...patch},now-86400000,[],now),[]);
  }
  assert.deepEqual(newBulletins(record,now-1000,[],now),[]);
});
test('a failed publisher does not invalidate other feeds or receive a success timestamp', async () => {
  const result = await collectFeeds(async url => {
    if (url.includes('feedburner')) throw Error('offline');
    if (url.includes('usgs.gov')) return new Response(JSON.stringify(quake));
    return new Response(rss('test bulletin','https://www.cwa.gov.tw/'));
  });
  assert.equal(result.sources.find(x => x.id === 'usgs').state,'ok');
  assert.equal(result.sources.find(x => x.id === 'cwa').items.length,1);
  assert.deepEqual(result.sources.find(x => x.id === 'cna'), {id:'cna',state:'unavailable',fetchedAt:null,items:[]});
});

test('site-wide watch requires opt-in, checks on reconnect, deduplicates announcements and stops on opt-out', async t => {
  class Element extends EventTarget {
    children = [];
    textContent = '';
    append(...parts) { this.children.push(...parts); }
    replaceChildren(...parts) { this.children = parts; }
    setAttribute() {}
  }
  const dom = new Element();
  dom.createElement = () => new Element();
  dom.createTextNode = text => text;
  const win = new EventTarget();
  const store = new Map();
  const globals = {
    document:dom, window:win,
    localStorage:{getItem:key => store.get(key) ?? null,setItem:(key,value) => store.set(key,value)}
  };
  const restore = [];
  for (const [key,value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    restore.push(() => { if (old) Object.defineProperty(globalThis,key,old); else delete globalThis[key]; });
  }
  let now = Date.parse('2026-12-03T06:00:00Z');
  t.mock.method(Date,'now',() => now);
  let offline = false;
  let calls = 0;
  const issuedAt = new Date(now).toISOString();
  t.mock.method(globalThis,'fetch',async () => {
    calls++;
    if (offline) throw Error('offline');
    return Response.json({sources:[{id:'cwa',state:'ok',fetchedAt:new Date(now).toISOString(),
      items:[{title:'強風特報',issuedAt,url:'https://www.cwa.gov.tw/'}]}]});
  });
  const element = new Element();
  const stop = mountAlertWatch(element);
  t.after(() => { stop(); restore.forEach(fn => fn()); });
  const [controls,,status,latest] = element.children;
  const [toggle,device] = controls.children;
  const flush = () => new Promise(resolve => setImmediate(resolve));
  assert.equal(calls,0);
  assert.equal(device.hidden,true);
  toggle.dispatchEvent(new Event('click'));
  await flush();
  assert.equal(calls,1);
  assert.equal(latest.children[0].textContent,'New CWA bulletin');
  const originalAnnouncement = latest.children;
  win.dispatchEvent(new Event('online'));
  await flush();
  assert.equal(calls,2);
  assert.equal(latest.children,originalAnnouncement);
  offline = true;
  now += 16 * 60000;
  win.dispatchEvent(new Event('online'));
  await flush();
  assert.match(status.textContent,/unavailable/);
  assert.deepEqual(latest.children,[]);
  toggle.dispatchEvent(new Event('click'));
  win.dispatchEvent(new Event('online'));
  await flush();
  assert.equal(calls,3);
  assert.equal(status.textContent,'');
});
