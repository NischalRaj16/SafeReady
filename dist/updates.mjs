import { prepareTranslation } from './assistant-tools.mjs';
import { mountWeather } from './weather.mjs';
const copy = {
  en: {
    cwa:'CWA earthquake & weather bulletins', cna:'Central News Agency · disaster headlines',
    usgs:'USGS Taiwan earthquakes', event:'Event time', seismology:'Up to five regional earthquake reports with a USGS location labeled Taiwan in the past 30 days.',
    refresh:'Refresh updates', fetching:'Checking publishers…', fetched:'Fetched', issued:'Published',
    cached:'Saved copy · refresh unavailable', failed:'Source unavailable', stale:'Older than 24 hours',
    empty:'No matching headlines in this feed.', pending:'Checking source…',
    scope:'Checks every minute while this page is visible. Open a bulletin for affected areas, validity and cancellations. News headlines must mention a Taiwan location.',
    direct:'Check a source directly', ncdr:'NCDR public warnings', weather:'CWA weather', satellite:'CWA satellite imagery', news:'CNA English news',
    old:'This copy is older than 15 minutes.', source:'Open publisher', complete:'Source check finished.', officialApp:'For alerts when SafeReady is closed, use Taiwan Fire Agency’s official disaster app and device emergency alerts.'
  },
  zh: {
    cwa:'中央氣象署地震與天氣公告', cna:'中央通訊社・災害相關標題',
    usgs:'美國地質調查所・臺灣地震', event:'發震時間', seismology:'顯示近 30 天美國地質調查所將地點標示為臺灣的地震，最多五筆。',
    refresh:'重新整理', fetching:'正在檢查資料來源…', fetched:'擷取時間', issued:'發布時間',
    cached:'已儲存的副本・無法更新', failed:'暫時無法取得資料', stale:'發布已超過 24 小時',
    empty:'此動態消息中沒有符合條件的標題。', pending:'正在查詢…',
    scope:'此頁開啟時每分鐘更新。請開啟原文確認影響地區、有效時間與解除狀態。新聞標題需包含臺灣地名。',
    direct:'直接查看資料來源', ncdr:'國家災害防救科技中心示警', weather:'中央氣象署天氣', satellite:'中央氣象署衛星雲圖', news:'中央社英文新聞',
    old:'此副本已超過 15 分鐘。', source:'查看發布單位', complete:'已完成來源檢查。', officialApp:'SafeReady 關閉時，請使用消防署官方防災 APP 與手機緊急警報接收通知。'
  }
};
const publisher = {cwa:'https://www.cwa.gov.tw/', usgs:'https://earthquake.usgs.gov/earthquakes/map/', cna:'https://www.cna.com.tw/'};
const cacheKey = 'safeready-public-updates-v2';
const minute = 60000;
const maxAlertAge = 15 * minute;

async function fetchSources(signal) {
  const res = await fetch('/api/updates',{cache:'no-store', signal});
  if (!res.ok) throw Error('Could not retrieve updates');
  const payload = await res.json();
  if (!Array.isArray(payload.sources)) throw Error('Invalid update payload');
  return payload.sources;
}

function node(tag, content, cls) {
  const e = document.createElement(tag);
  if (content) e.textContent = content;
  if (cls) e.className = cls;
  return e;
}
function link(title, href) {
  const a = node('a', title);
  a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
}

function validSnapshot(s, id) {
  if (!s || s.id !== id || s.state !== 'ok' || !Number.isFinite(Date.parse(s.fetchedAt)) || !Array.isArray(s.items)) return false;
  const host = {cwa:'cwa.gov.tw',cna:'cna.com.tw',usgs:'earthquake.usgs.gov'}[id];
  return s.items.length <= 5 && s.items.every(item => {
    try {
      const url = new URL(item.url);
      return typeof item.title === 'string' && Number.isFinite(Date.parse(item.issuedAt)) &&
        url.protocol === 'https:' && (url.hostname === host || url.hostname.endsWith('.' + host));
    } catch { return false; }
  });
}

export function mountUpdates(element, lang = 'en') {
  const t = copy[lang] || copy.en;
  const date = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-TW':'en-GB',
    {dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Taipei'});
  const format = value => date.format(new Date(value)) + ' (UTC+8)';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(cacheKey)) || {}; } catch {}
  let latest = null;
  let disposed = false;
  const controller = new AbortController();
  const wrapper = node('div', '', 'stack');
  const weatherHost=node('div');const stopWeather=mountWeather(weatherHost,lang);
  const refresh = node('button', t.refresh, 'btn');
  refresh.type = 'button';
  const status = node('span'); status.setAttribute('role','status');
  const cards = node('div', '', 'stack');
  const sources = node('section', '', 'card stack');
  sources.append(node('h3',t.direct));
  for (const [label,url] of [
    [t.ncdr,'https://alerts.ncdr.nat.gov.tw/'], [t.weather,'https://www.cwa.gov.tw/'],
    [t.satellite,'https://www.cwa.gov.tw/V8/E/W/OBS_Sat.html'], [t.news,'https://focustaiwan.tw/']
  ]) sources.append(link(label,url));
  sources.append(node('p',t.officialApp),link(lang==='zh'?'消防署全民防災 e 點通':'NFA disaster app','https://www.nfa.gov.tw/cht/index.php?code=list&ids=1520'));
  wrapper.append(weatherHost,node('p',t.scope),refresh,status,cards,sources);
  element.replaceChildren(wrapper);

  function draw() {
    cards.replaceChildren();
    for (const id of Object.keys(publisher)) {
      const card = node('section','','card stack');
      card.append(node('h3', t[id]));
      if (id === 'usgs') card.append(node('p',t.seismology));
      const live = latest?.find(x => x.id === id);
      const ok = validSnapshot(live,id);
      const snapshot = ok ? live : saved[id];
      if (validSnapshot(snapshot,id)) {
        if (!ok) card.append(node('strong',t.cached));
        card.append(node('small',t.fetched + ' · ' + format(snapshot.fetchedAt)));
        if (Date.now() - Date.parse(snapshot.fetchedAt) > 900000) card.append(node('p',t.old));
        if (!snapshot.items.length) card.append(node('p',t.empty));
        for (const item of snapshot.items) {
          const block = node('div','','stack');
          const article = link(item.title,item.url); article.lang = id === 'usgs' ? 'en' : 'zh-Hant';
          block.append(article,node('small',(id === 'usgs' ? t.event : t.issued) + ' · ' + format(item.issuedAt)));
          const translate=node('button',lang==='zh'?'翻譯標題':lang==='vi'?'Dịch tiêu đề':'Translate headline','btn');
          translate.type='button';translate.onclick=()=>{prepareTranslation(item.title);location.hash='#translate';};
          block.append(translate);
          if (Date.now() - Date.parse(item.issuedAt) > 86400000) block.append(node('small',t.stale));
          card.append(block);
        }
      } else {
        card.append(node('p',latest ? t.failed : t.pending));
      }
      card.append(link(t.source,publisher[id]));
      cards.append(card);
    }
  }
  async function load() {
    if (refresh.disabled) return;
    refresh.disabled = true; status.textContent = t.fetching;
    try {
      latest = await fetchSources(controller.signal);
      for (const id of Object.keys(publisher)) {
        const s = latest.find(x => x.id === id);
        if (validSnapshot(s,id)) saved[id] = s;
      }
      try { localStorage.setItem(cacheKey,JSON.stringify(saved)); } catch {}
    } catch { latest = []; }
    if (!disposed) {
      refresh.disabled = false; status.textContent = t.complete; draw();
    }
  }
  refresh.addEventListener('click',load);
  draw(); load();
  const refreshVisible = () => { if (!document.hidden) load(); };
  document.addEventListener('visibilitychange',refreshVisible);
  window.addEventListener('online',refreshVisible);
  const timer = setInterval(refreshVisible,minute);
  return () => {
    disposed = true; clearInterval(timer); controller.abort();stopWeather();
    document.removeEventListener('visibilitychange',refreshVisible);
    window.removeEventListener('online',refreshVisible);
  };
}

const watchText = {
  en: {on:'Stop bulletin watch',off:'Watch Taiwan bulletins',title:'CWA bulletin watch',
    checking:'Checking CWA…',ready:'CWA last checked',unavailable:'CWA unavailable. Retrying in one minute.',
    explain:'Watch for new official weather and earthquake bulletins while SafeReady is open.',
    recent:'New CWA bulletin',more:'Open bulletin',enable:'Enable device notifications',
    disable:'Turn off device notifications',blocked:'Device notifications are blocked. Alerts appear here.',
    deviceFailed:'Device notification unavailable. Alerts appear here.',closed:'Closed-app alerts require the official NFA app or device emergency alerts.'},
  zh: {on:'停止監看',off:'監看臺灣公告',title:'氣象署公告監看',
    checking:'正在查詢氣象署…',ready:'上次查詢氣象署',unavailable:'暫時無法連線至氣象署，一分鐘後重試。',
    explain:'開啟 SafeReady 期間，監看氣象署發布的天氣與地震公告。',
    recent:'氣象署新公告',more:'查看公告',enable:'啟用裝置通知',
    disable:'關閉裝置通知',blocked:'裝置通知已遭封鎖，公告將於此處顯示。',
    deviceFailed:'裝置通知無法使用，公告將於此處顯示。',closed:'關閉 SafeReady 後，請使用消防署官方 APP 或手機緊急警報。'}
};
const watchKey = 'safeready-cwa-watch-v1';
const seenKey = 'safeready-cwa-seen-v1';
const temporary = new Map();
function readSetting(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    if (value !== null) return JSON.parse(value);
  } catch {}
  return temporary.get(key) ?? fallback;
}
function writeSetting(key, value) {
  temporary.set(key,value);
  try { localStorage.setItem(key,JSON.stringify(value)); } catch {}
}

function itemKey(x) { return x.issuedAt + '|' + x.title + '|' + x.url; }

// Only newly issued official reports can trigger an alert. RSS publication alone
// does not establish current validity or an impact at the user's location.
export function newBulletins(snapshot, since, seen, now = Date.now()) {
  if (!validSnapshot(snapshot,'cwa') || !Number.isFinite(since)) return [];
  const fetched = Date.parse(snapshot.fetchedAt);
  if (now - fetched > 2 * minute || fetched > now + 5000) return [];
  const ids = new Set(seen);
  return snapshot.items.filter(item => {
    const issued = Date.parse(item.issuedAt);
    const id = itemKey(item);
    if (issued < since || issued > now || now - issued > maxAlertAge || ids.has(id)) return false;
    if (/測試|演練|演習|無警特報|無警報|無特報|目前無|\btest\b/i.test(item.title)) return false;
    ids.add(id);
    return true;
  });
}

export function mountAlertWatch(element, lang = 'en') {
  const t = watchText[lang] || watchText.en;
  const state = () => readSetting(watchKey,{since:null,device:false});
  const toggle = node('button', '', 'btn');
  const device = node('button', '', 'btn');
  toggle.type = device.type = 'button';
  const status = node('small'); status.setAttribute('role','status');
  const latest = node('div'); latest.setAttribute('aria-live','polite');
  const controls = node('div','','actions');
  controls.append(toggle,device);
  const about = node('small',t.explain);
  element.replaceChildren(controls,about,status,latest);
  const format = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-TW' : 'en-GB',
    {timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit',hour12:false});
  let stopped = false;
  let activeRequest = null;
  let displayedTime = 0;
  const supportsDevice = 'Notification' in window && window.isSecureContext;

  function updateControls() {
    const { since, device:enabled } = state();
    toggle.textContent = since ? t.on : t.off;
    toggle.setAttribute('aria-pressed',String(Boolean(since)));
    device.hidden = !since || !supportsDevice;
    device.textContent = enabled ? t.disable : t.enable;
    device.setAttribute('aria-pressed',String(Boolean(enabled)));
    if (!since) { status.textContent = ''; latest.replaceChildren(); }
  }

  async function poll() {
    const { since } = state();
    if (displayedTime && Date.now() - displayedTime > maxAlertAge) latest.replaceChildren();
    if (!since || stopped || activeRequest) return;
    const request = new AbortController();
    activeRequest = request;
    const timeout = setTimeout(() => request.abort(),12000);
    if (!status.textContent) status.textContent = t.checking;
    try {
      const sources = await fetchSources(request.signal);
      if (stopped || state().since !== since) return;
      const cwa = sources.find(s => s.id === 'cwa');
      if (!validSnapshot(cwa,'cwa') || Math.abs(Date.now() - Date.parse(cwa.fetchedAt)) > 2 * minute)
        throw Error('No fresh source');
      status.textContent = t.ready + ' · ' + format.format(new Date(cwa.fetchedAt)) + ' (UTC+8)';
      async function announce() {
        if (stopped || state().since !== since) return;
        const seen = readSetting(seenKey,[]);
        const items = newBulletins(cwa,since,Array.isArray(seen) ? seen : []);
        if (!items.length) return;
        writeSetting(seenKey,[...(Array.isArray(seen) ? seen : []), ...items.map(itemKey)].slice(-100));
        const rows = items.map(item => {
          const row = node('p');
          const article = link(item.title,item.url);
          article.lang = 'zh-Hant';
          row.append(article,document.createTextNode(' · ' + format.format(new Date(item.issuedAt)) + ' (UTC+8)'));
          return row;
        });
        latest.replaceChildren(node('strong',t.recent),...rows);
        displayedTime = Math.max(...items.map(item => Date.parse(item.issuedAt)));
        if (!supportsDevice || !state().device || Notification.permission !== 'granted') return;
        const item = items[0];
        const options = {body:item.title + ' · ' + format.format(new Date(item.issuedAt)) + ' (UTC+8)',tag:itemKey(item)};
        try {
          const registration = await navigator.serviceWorker?.getRegistration();
          if (stopped || !state().device || state().since !== since) return;
          if (registration?.active) await registration.showNotification(t.recent,options);
          else new Notification(t.recent,options);
        } catch { status.textContent = t.deviceFailed; }
      }
      if (navigator.locks?.request) await navigator.locks.request(seenKey,announce);
      else await announce();
    } catch {
      if (!stopped && state().since === since) status.textContent = t.unavailable;
    } finally {
      clearTimeout(timeout);
      if (activeRequest === request) activeRequest = null;
    }
  }
  toggle.addEventListener('click',() => {
    const since = state().since ? null : Date.now();
    writeSetting(watchKey,{since,device:false});
    activeRequest?.abort(); activeRequest = null;
    updateControls();
    if (since) poll();
  });
  device.addEventListener('click',async () => {
    const original = state();
    if (!supportsDevice || !original.since) return;
    let enabled = false;
    if (!original.device) {
      try { enabled = (await Notification.requestPermission()) === 'granted'; } catch {}
      if (!enabled) status.textContent = t.blocked;
    }
    if (stopped || state().since !== original.since) return;
    writeSetting(watchKey,{...original,device:enabled});
    updateControls();
  });
  function resume() { if (!document.hidden) poll(); }
  function sync(event) { if (event.key === watchKey) { updateControls(); poll(); } }
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('online',poll);
  window.addEventListener('storage',sync);
  const timer = setInterval(poll,minute);
  updateControls(); poll();
  return () => {
    stopped = true; activeRequest?.abort(); clearInterval(timer);
    document.removeEventListener('visibilitychange',resume);
    window.removeEventListener('online',poll);
    window.removeEventListener('storage',sync);
  };
}
