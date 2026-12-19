const VERSION='safeready-tw-v72';
const MAP_CACHE='safeready-map-tiles-v1';
const files=['./','./index.html','./style.css?v=72','./app.mjs?v=72','./wellness.mjs','./explore.mjs','./captain-chat.mjs','./transport.mjs','./geo.mjs','./cat-popup.mjs','./ai-stream.mjs','./engine.mjs','./icons.mjs','./connect.mjs','./motion.mjs','./reachable.mjs','./updates.mjs','./weather.mjs','./location.mjs','./shelters.mjs','./manifest.webmanifest','./assets/mark.svg','./assets/captain-cat.webp','./assets/captain-cat.png','./assets/captain-cat-3d.png','./assets/captain-cat-hello.gif','./assets/captain-cat-emotions.gif','./assets/captain-cat-calm.png','./assets/captain-cat-happy.png','./assets/captain-cat-sadness.png','./assets/captain-cat-anxiety.png','./assets/captain-cat-panic.png','./assets/captain-cat-anger.png','./assets/taiwan-atlas.webp','./assets/shelters.json','./assets/attractions.json','./assets/attractions-official.json','./assets/restaurants-official.json','./assets/michelin-picks.json'];
files.push('./map.mjs','./assistant-tools.mjs','./screen-language.mjs','./visuals.mjs','./missions.mjs','./assets/missions.json','./assets/islands.json','./assets/safety-scenes.svg');
files.push('./quick.mjs','./firstaid.mjs','./local-bridge.mjs');
files.push('./disaster-flow.mjs','./area-alerts.mjs');
    files.push('./cat-response.mjs');
files.push('./assets/icon-192.png','./assets/icon-512.png');
files.push('./account.mjs');
files.push('./profile.mjs');
files.push('./maps.mjs','./map-pack.mjs','./vendor/maplibre/maplibre-gl.mjs','./vendor/maplibre/maplibre-gl-worker.mjs','./vendor/maplibre/maplibre-gl.css','./assets/map-glyphs/Noto Sans Regular/0-255.pbf','./assets/map-glyphs/Noto Sans Regular/256-511.pbf');
const urls=new Set(files.map(file=>new URL(file,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(VERSION);
  await cache.addAll(files.map(file=>new Request(file,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('safeready-tw-') && key!==VERSION)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);url.hash='';
  if(event.request.method==='GET' && /^\/api\/map\/tiles\/\d{1,2}\/\d{1,5}\/\d{1,5}\.pbf$/.test(url.pathname)){
    event.respondWith((async()=>{const cache=await caches.open(MAP_CACHE);return (await cache.match(event.request))||fetch(event.request);})());
    return;
  }
  if(event.request.method!=='GET'||!urls.has(url.href))return;
  event.respondWith((async()=>(await (await caches.open(VERSION)).match(url.href)) || fetch(event.request))());
});
