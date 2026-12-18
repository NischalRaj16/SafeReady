// Disaster pipeline: area alerts -> "Are you OK?" -> danger + stress triage -> guidance -> safety -> follow-up.
// Everything here works offline except fetching new alerts, Google Maps directions and translation.
import { COUNTIES, FEED_HOME, alertsFor, explain, rank, countyFromArea } from './area-alerts.mjs';
import { handOff } from './captain-chat.mjs';
import { canSpeak, speakGuidance, stopGuidance } from './connect.mjs';
import { prepareTranslation } from './assistant-tools.mjs';
import { saveMoodEntry } from './wellness.mjs';

// Same formulas as shelters.mjs, kept here so shelters.mjs can import this module without a cycle.
const RAD = Math.PI / 180;
export function distanceKm(lat, lon, bLat, bLon) {
  const a = Math.sin((bLat - lat) * RAD / 2) ** 2 + Math.cos(lat * RAD) * Math.cos(bLat * RAD) * Math.sin((bLon - lon) * RAD / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}
export function bearingDegrees(lat, lon, bLat, bLon) {
  const d = (bLon - lon) * RAD, y = Math.sin(d) * Math.cos(bLat * RAD);
  const x = Math.cos(lat * RAD) * Math.sin(bLat * RAD) - Math.sin(lat * RAD) * Math.cos(bLat * RAD) * Math.cos(d);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}

const KEYS = { county: 'sr-area-county', seen: 'sr-area-seen', alerts: 'sr-area-alerts', followUp: 'sr-disaster-followup' };
const FOLLOW_UP_HOURS = 3;
const POLL = 3 * 60_000;

const TEXT = {
  en: {
    alertsTitle: 'Disaster alerts near you', choose: 'Choose your area', useLocation: 'Use my location', locating: 'Finding your area…',
    noLocation: 'Location unavailable. Choose your area from the list.', change: 'Change area', show: 'Show', hide: 'Hide',
    none: 'No active official alerts for', count: n => n === 1 ? '1 active alert in' : `${n} active alerts in`,
    updated: 'Checked', saved: 'Saved copy from', unavailable: 'Alerts are unavailable right now. Check the official site.',
    officialSite: 'NCDR alerts (official)', openOnly: 'SafeReady checks alerts only while it is open. Keep your phone’s emergency alerts turned on.',
    levels: { act: 'Act now', prepare: 'Get ready', watch: 'Be aware' }, todo: 'What you can do', todoNote: 'General advice from SafeReady, not part of the alert.',
    original: 'Original alert (Chinese)', translate: 'Translate', source: 'Open the original', issuer: 'Issued by', until: 'Until',
    areYouOk: (what, area) => `${what} There is an official alert for ${area}. Are you OK?`, ok: 'I’m OK', help: 'I need help', later: 'Not now',
    okReply: 'Good. To stay safe:', followTitle: 'Captain Cat is checking in', followText: 'It has been a few hours since you asked for help. How are you now?',
    safeNow: 'I’m safe now', stillNot: 'I still need help', talk: 'Talk to Captain Cat', remindLater: 'Ask me again in an hour',
    assess: 'What SafeReady checked', danger: 'Danger', stress: 'Stress', yes: 'yes', no: 'no', high: 'high', normal: 'normal',
    callNow: n => `Call ${n} now`, mostImportant: 'Most important now', showAll: 'Show all steps', allSteps: 'All steps',
    card119: 'What to tell 119', card110: 'What to tell 110', cardHint: 'Read it out when they answer, or show it to someone nearby.',
    people: 'How many people?', injured: 'Is anyone hurt?', hurtYes: 'Yes', hurtNo: 'No', hurtUnsure: 'Not sure',
    addLocation: 'Add my location', locationAdded: 'Location added. Check the nearest-place name before you read it out.',
    readZh: 'Read aloud in Chinese', calmTitle: 'Let’s slow down together', calmText: 'You are not alone. Breathe in gently for 4, then out for 6.',
    breathe: 'Breathe with me (30 seconds)', breatheIn: 'Breathe in…', breatheOut: 'Breathe out…', breatheDone: 'Well done. Now one step at a time.',
    support1925: '1925 · 24-hour mental health support', oneStep: (i, n) => `Step ${i} of ${n}`, next: 'Next step', done: 'That was the last step.',
    calmNote: 'No immediate danger detected and you sound calm, so here are the full steps.',
    safetyTitle: 'Get to safety', findNearest: 'Find the nearest shelters', searchAll: 'Search all shelters', talkLocal: 'Talk with a local', family: 'Message my family',
    straight: (km, dir) => `${km} km straight-line · ${dir}`, directions: 'Directions', compass: 'Compass', chinese: 'Show in Chinese',
    directionsNote: 'Directions open Google Maps, which then receives your location. Routes do not show flooding or landslides.',
    listingNote: 'These are listed earthquake shelters. A listing does not mean the site is open or the way there is safe.',
    compassTitle: 'Head to', compassWaiting: 'Waiting for GPS…', compassNoHeading: 'Hold the phone flat with the top pointing north (N).', close: 'Close',
    compassNote: 'Straight-line direction, not a route. Avoid rivers, slopes and damaged buildings on the way.', accuracy: m => `GPS accuracy about ${m} m`,
    arrived: 'You are within about 50 m.', askWay: 'Could you show me how to get here?',
    suspect: 'The map point for this site may be wrong in the official list, so directions search by its address.',
    hazardAdvice: {
      tsunami: 'Go inland or uphill now. Do not wait to reach a listed shelter.',
      flood: 'Go to a higher floor or higher ground by a dry route. Use a shelter below only if the way there is dry.',
      landslide: 'Move sideways, away from the slope and stream, to stable ground. Follow evacuation orders.',
      earthquake: 'When the shaking stops, go to an open area away from buildings. These are listed earthquake shelters.',
      fire: 'Get out and stay out. Meet others at a safe open place.',
      typhoon: 'Stay in a safe building. Go to a shelter if officials tell you to evacuate.',
      other: 'These are listed shelters near you.'
    }
  },
  vi: {
    alertsTitle: 'Cảnh báo thiên tai gần bạn', choose: 'Chọn khu vực của bạn', useLocation: 'Dùng vị trí của tôi', locating: 'Đang tìm khu vực…',
    noLocation: 'Không lấy được vị trí. Hãy chọn khu vực trong danh sách.', change: 'Đổi khu vực', show: 'Xem', hide: 'Ẩn',
    none: 'Không có cảnh báo chính thức nào ở', count: n => `${n} cảnh báo đang có ở`,
    updated: 'Đã kiểm tra lúc', saved: 'Bản đã lưu lúc', unavailable: 'Hiện chưa lấy được cảnh báo. Hãy xem trang chính thức.',
    officialSite: 'Cảnh báo NCDR (chính thức)', openOnly: 'SafeReady chỉ kiểm tra cảnh báo khi đang mở. Hãy bật cảnh báo khẩn cấp trên điện thoại.',
    levels: { act: 'Hành động ngay', prepare: 'Chuẩn bị', watch: 'Lưu ý' }, todo: 'Bạn có thể làm gì', todoNote: 'Lời khuyên chung của SafeReady, không nằm trong cảnh báo.',
    original: 'Nội dung gốc (tiếng Trung)', translate: 'Dịch', source: 'Mở bản gốc', issuer: 'Cơ quan phát', until: 'Đến',
    areYouOk: (what, area) => `${what} Đang có cảnh báo chính thức ở ${area}. Bạn có ổn không?`, ok: 'Tôi ổn', help: 'Tôi cần giúp', later: 'Để sau',
    okReply: 'Tốt. Để an toàn:', followTitle: 'Captain Cat hỏi thăm bạn', followText: 'Đã vài giờ kể từ khi bạn cần giúp đỡ. Bây giờ bạn thế nào?',
    safeNow: 'Tôi đã an toàn', stillNot: 'Tôi vẫn cần giúp', talk: 'Nói chuyện với Captain Cat', remindLater: 'Hỏi lại sau 1 giờ',
    assess: 'SafeReady đã kiểm tra', danger: 'Nguy hiểm', stress: 'Căng thẳng', yes: 'có', no: 'không', high: 'cao', normal: 'bình thường',
    callNow: n => `Gọi ${n} ngay`, mostImportant: 'Quan trọng nhất lúc này', showAll: 'Xem tất cả các bước', allSteps: 'Tất cả các bước',
    card119: 'Nói gì với 119', card110: 'Nói gì với 110', cardHint: 'Đọc khi tổng đài nghe máy, hoặc đưa cho người bên cạnh xem.',
    people: 'Có mấy người?', injured: 'Có ai bị thương không?', hurtYes: 'Có', hurtNo: 'Không', hurtUnsure: 'Không chắc',
    addLocation: 'Thêm vị trí của tôi', locationAdded: 'Đã thêm vị trí. Kiểm tra tên địa điểm gần nhất trước khi đọc.',
    readZh: 'Đọc bằng tiếng Trung', calmTitle: 'Mình cùng chậm lại nhé', calmText: 'Bạn không một mình. Hít vào nhẹ trong 4 nhịp, thở ra trong 6 nhịp.',
    breathe: 'Thở cùng tôi (30 giây)', breatheIn: 'Hít vào…', breatheOut: 'Thở ra…', breatheDone: 'Tốt lắm. Giờ làm từng bước một.',
    support1925: '1925 · Đường dây hỗ trợ tâm lý 24 giờ', oneStep: (i, n) => `Bước ${i}/${n}`, next: 'Bước tiếp theo', done: 'Đó là bước cuối cùng.',
    calmNote: 'Không thấy nguy hiểm trước mắt và bạn có vẻ bình tĩnh, nên đây là đầy đủ các bước.',
    safetyTitle: 'Đến nơi an toàn', findNearest: 'Tìm nơi trú ẩn gần nhất', searchAll: 'Tìm trong tất cả nơi trú ẩn', talkLocal: 'Nói chuyện với người địa phương', family: 'Nhắn tin cho gia đình',
    straight: (km, dir) => `${km} km đường chim bay · ${dir}`, directions: 'Chỉ đường', compass: 'La bàn', chinese: 'Hiện bằng tiếng Trung',
    directionsNote: 'Nút chỉ đường mở Google Maps, Google sẽ nhận vị trí của bạn. Lộ trình không biết chỗ ngập hay sạt lở.',
    listingNote: 'Đây là danh sách nơi trú ẩn động đất. Có trong danh sách không có nghĩa là đang mở cửa hay đường đến an toàn.',
    compassTitle: 'Đi đến', compassWaiting: 'Đang chờ GPS…', compassNoHeading: 'Đặt điện thoại nằm ngang, đầu máy hướng về phía bắc (N).', close: 'Đóng',
    compassNote: 'Đây là hướng đường chim bay, không phải lộ trình. Tránh sông, sườn dốc và nhà hư hại trên đường đi.', accuracy: m => `GPS sai số khoảng ${m} m`,
    arrived: 'Bạn còn cách khoảng 50 m.', askWay: 'Bạn có thể chỉ tôi đường đến đây không?',
    suspect: 'Vị trí trên bản đồ của nơi này có thể sai trong danh sách chính thức, nên nút chỉ đường tìm theo địa chỉ.',
    hazardAdvice: {
      tsunami: 'Đi vào sâu trong đất liền hoặc lên cao ngay. Đừng đợi đến được nơi trú ẩn trong danh sách.',
      flood: 'Lên tầng cao hoặc chỗ cao theo đường khô ráo. Chỉ đến nơi trú ẩn bên dưới nếu đường đi không ngập.',
      landslide: 'Đi sang ngang, tránh xa sườn dốc và khe suối, đến chỗ đất vững. Làm theo lệnh sơ tán.',
      earthquake: 'Khi hết rung, ra chỗ trống tránh xa nhà cửa. Đây là các nơi trú ẩn động đất trong danh sách.',
      fire: 'Ra ngoài và không quay lại. Tập trung ở chỗ trống an toàn.',
      typhoon: 'Ở trong tòa nhà an toàn. Đến nơi trú ẩn nếu chính quyền yêu cầu sơ tán.',
      other: 'Đây là các nơi trú ẩn gần bạn.'
    }
  }
};
const tx = lang => TEXT[lang === 'vi' ? 'vi' : 'en'];
const countyName = (zh, lang) => { const c = COUNTIES.find(x => x.zh === zh); return c ? `${lang === 'vi' ? c.vi : c.en} (${c.zh})` : zh; };

const HAZARD_ZH = { earthquake: '地震', tsunami: '海嘯', fire: '火災', flood: '淹水', landslide: '土石流或落石', typhoon: '颱風或豪雨', medical: '有人受傷或身體不適', trapped: '有人受困', lost_hiker: '登山迷路' };
const HAZARD_EN = { earthquake: 'Earthquake', tsunami: 'Tsunami', fire: 'Fire', flood: 'Flooding', landslide: 'Landslide or rockfall', typhoon: 'Typhoon or heavy rain', medical: 'Someone is hurt or ill', trapped: 'Someone is trapped', lost_hiker: 'Lost on a trail' };
const HANDOFF_PHRASE = { typhoon: 'Heavy rain where I am.', flood: 'Flooding where I am.', landslide: 'Landslide risk where I am.', earthquake: 'There was an earthquake where I am.', tsunami: 'Tsunami warning where I am.' };

function read(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } }
function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function button(text, cls = 'btn') { const b = el('button', cls, text); b.type = 'button'; return b; }
function link(text, href, cls = 'btn', external = false) {
  const a = el('a', cls, text); a.href = href;
  if (external) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  return a;
}
const timeFmt = iso => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const dirOf = deg => DIRS[Math.round(deg / 45) % 8];

// Some rows of the official list have coordinates that do not match their address: a placeholder point
// shared by sites in different counties, or a point far from every other site of the same county.
// Those are left out of "nearest" and get directions by address instead of by coordinates.
const rowKey = r => `${r[0]}|${r[1]}|${r[3]},${r[4]}`;
const cell = (lat, lon) => `${Math.floor(lat * 20)},${Math.floor(lon * 20)}`;
export function findSuspectShelters(rows) {
  const valid = rows.filter(r => Number.isFinite(r[3]) && Number.isFinite(r[4]));
  const suspect = new Set(), byPoint = new Map(), grid = new Map();
  for (const r of valid) {
    const point = `${r[3]},${r[4]}`;
    if (!byPoint.has(point)) byPoint.set(point, new Set());
    byPoint.get(point).add(countyFromArea(r[1]));
  }
  for (const r of valid) {
    if (byPoint.get(`${r[3]},${r[4]}`).size > 1) { suspect.add(rowKey(r)); continue; }
    const k = cell(r[3], r[4]);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(r);
  }
  for (const r of valid) {
    if (suspect.has(rowKey(r))) continue;
    const county = countyFromArea(r[1]);
    if (!county) continue;
    const [la, lo] = [Math.floor(r[3] * 20), Math.floor(r[4] * 20)];
    const others = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) others.push(...(grid.get(`${la + a},${lo + b}`) || []).filter(o => o !== r));
    if (others.length && !others.some(o => countyFromArea(o[1]) === county)) suspect.add(rowKey(r));
  }
  return suspect;
}
let suspectRows = null;
export const isSuspectShelter = row => Boolean(suspectRows?.has(rowKey(row)));

let shelterRows = null;
async function loadShelters() {
  shelterRows ||= fetch('./assets/shelters.json').then(r => { if (!r.ok) throw Error('shelters'); return r.json(); })
    .then(rows => { suspectRows = findSuspectShelters(rows); return rows; })
    .catch(error => { shelterRows = null; throw error; });
  return shelterRows;
}
export function nearestShelters(rows, lat, lon, count = 3, suspect = suspectRows || findSuspectShelters(rows)) {
  return rows.filter(r => Number.isFinite(r[3]) && Number.isFinite(r[4]) && !suspect.has(rowKey(r)))
    .map(row => ({ row, km: distanceKm(lat, lon, row[3], row[4]) }))
    .sort((a, b) => a.km - b.km).slice(0, count);
}
// "臺北市大同區" + "臺北市大同區長安西路…" or "萬華區中華路…" without repeating the district.
export function fullAddress(row) {
  const area = String(row[1] || ''), address = String(row[2] || '');
  if (!address) return area;
  if (address.startsWith(area)) return address;
  const district = area.replace(/^[\u4e00-\u9fff]{2}[縣市]/, '');
  if (district && address.startsWith(district)) return area.slice(0, area.length - district.length) + address;
  return area + address;
}
function locate(options = {}) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(Error('unsupported')); return; }
    navigator.geolocation.getCurrentPosition(p => resolve(p.coords), reject, { timeout: 12000, maximumAge: 60000, ...options });
  });
}

// ---------- 1. Area alerts and "Are you OK?" ----------

export function mountAreaAlerts(host, lang = 'en') {
  if (!host) return () => {};
  injectStyle();
  const t = tx(lang);
  let stopped = false, open = false, timer, request;
  let data = read(KEYS.alerts, null);
  host.classList.add('aa-host');

  function render() {
    if (stopped) return;
    host.replaceChildren();
    renderFollowUp();
    const county = read(KEYS.county, null);
    const bar = el('div', 'aa-bar');
    host.append(bar);
    if (!county) {
      bar.append(el('strong', '', t.alertsTitle), areaPicker());
      return;
    }
    const now = Date.now();
    const mine = alertsFor(data?.alerts, county).filter(a => !a.expires || Date.parse(a.expires) > now);
    const top = mine[0];
    bar.dataset.level = top?.level || 'none';
    const summary = el('span', 'aa-summary', mine.length ? `${t.count(mine.length)} ${countyName(county, lang)}` : `${t.none} ${countyName(county, lang)}`);
    summary.prepend(el('span', 'aa-dot'));
    bar.append(summary);
    if (data?.fetchedAt) bar.append(el('small', 'aa-time', `${data.fresh === false ? t.saved : t.updated} ${timeFmt(data.fetchedAt)}`));
    if (mine.length) {
      const toggle = button(open ? t.hide : t.show, 'text-btn');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.onclick = () => { open = !open; render(); };
      bar.append(toggle);
    }
    const change = button(t.change, 'text-btn');
    change.onclick = () => { write(KEYS.county, null); render(); };
    bar.append(change);
    if (!data || data.state === 'unavailable') {
      const p = el('p', 'aa-note', t.unavailable + ' ');
      p.append(link(t.officialSite, FEED_HOME, '', true));
      host.append(p);
    }
    const seen = read(KEYS.seen, []);
    const ask = mine.find(a => rank(a.level) >= 2 && !seen.includes(a.id));
    if (ask) host.append(askCard(ask, county));
    if (open && mine.length) {
      const list = el('div', 'aa-list');
      for (const a of mine) list.append(alertCard(a));
      const note = el('p', 'aa-note', t.openOnly + ' ');
      note.append(link(t.officialSite, FEED_HOME, '', true));
      host.append(list, note);
    }
  }

  function areaPicker() {
    const wrap = el('span', 'aa-picker');
    const select = el('select');
    select.setAttribute('aria-label', t.choose);
    select.add(new Option(t.choose, ''));
    for (const c of COUNTIES) select.add(new Option(`${lang === 'vi' ? c.vi : c.en} · ${c.zh}`, c.zh));
    select.onchange = () => { if (select.value) { write(KEYS.county, select.value); refresh(); render(); } };
    const gps = button(t.useLocation, 'text-btn');
    const status = el('small', '', '');
    status.setAttribute('role', 'status');
    gps.onclick = async () => {
      status.textContent = t.locating;
      try {
        const [coords, rows] = await Promise.all([locate(), loadShelters()]);
        const nearest = nearestShelters(rows, coords.latitude, coords.longitude, 1)[0];
        const county = nearest && countyFromArea(nearest.row[1]);
        if (!county) throw Error('county');
        write(KEYS.county, county); refresh(); render();
      } catch { status.textContent = t.noLocation; }
    };
    wrap.append(select, gps, status);
    return wrap;
  }

  function alertCard(a) {
    const { what, todo } = explain(a, lang);
    const card = el('article', 'aa-card');
    card.dataset.level = a.level;
    const head = el('div', 'aa-head');
    head.append(el('span', 'aa-badge', t.levels[a.level]), el('strong', '', what));
    const todoBox = el('p', 'aa-todo');
    todoBox.append(el('strong', '', t.todo + ': '), document.createTextNode(todo));
    const original = el('details', 'aa-original');
    const sum = el('summary', '', t.original);
    const zh = el('p', '', a.summary); zh.lang = 'zh-Hant';
    original.append(sum, zh);
    const meta = el('small', 'aa-meta', `${t.issuer}: ${a.author || 'NCDR'}${a.expires ? ` · ${t.until} ${timeFmt(a.expires)}` : ''}`);
    const actions = el('div', 'aa-actions');
    const tr = button(t.translate, 'text-btn');
    tr.onclick = () => { prepareTranslation(a.summary); location.hash = '#translate'; };
    actions.append(tr, link(t.source, a.url || FEED_HOME, 'text-btn', true));
    card.append(head, todoBox, el('small', 'aa-meta', t.todoNote), original, meta, actions);
    return card;
  }

  function askCard(a, county) {
    const { what, todo } = explain(a, lang);
    const card = el('section', 'aa-ask');
    card.dataset.level = a.level;
    card.setAttribute('role', 'alertdialog');
    card.setAttribute('aria-label', t.alertsTitle);
    const img = el('img'); img.src = './assets/captain-cat-anxiety.png'; img.alt = ''; img.width = 56; img.height = 56;
    const text = el('p', '', t.areYouOk(what, countyName(county, lang)));
    const reply = el('p', 'aa-reply'); reply.setAttribute('role', 'status');
    const actions = el('div', 'aa-actions');
    const ok = button(t.ok), help = button(t.help, 'btn btn-primary'), later = button(t.later, 'text-btn');
    const answer = () => write(KEYS.seen, [...read(KEYS.seen, []), a.id].slice(-200));
    ok.onclick = () => { answer(); actions.remove(); reply.textContent = `${t.okReply} ${todo}`; setTimeout(render, 12000); };
    help.onclick = () => {
      answer(); open = false;
      handOff('danger', `I need help. ${HANDOFF_PHRASE[a.hazard] || 'There is an emergency where I am.'}`);
      if (location.hash === '#guide') window.dispatchEvent(new HashChangeEvent('hashchange'));
      else location.hash = '#guide';
      render();
    };
    later.onclick = () => { card.remove(); };
    actions.append(help, ok, later);
    const body = el('div');
    body.append(text, actions, reply);
    card.append(img, body);
    return card;
  }

  // ---------- 5. Follow-up a few hours later ----------
  function renderFollowUp() {
    const due = read(KEYS.followUp, null);
    if (!due || Date.now() < due.at) return;
    const card = el('section', 'aa-ask aa-follow');
    const img = el('img'); img.src = './assets/captain-cat-calm.png'; img.alt = ''; img.width = 56; img.height = 56;
    const body = el('div');
    const actions = el('div', 'aa-actions');
    const safe = button(t.safeNow, 'btn btn-primary'), still = button(t.stillNot), talk = button(t.talk), later = button(t.remindLater, 'text-btn');
    safe.onclick = () => { write(KEYS.followUp, null); try { saveMoodEntry({ mood: 'okay', note: 'Disaster check-in: safe now' }); } catch {} render(); };
    still.onclick = () => { write(KEYS.followUp, null); try { saveMoodEntry({ mood: 'anxious', note: 'Disaster check-in: still needs help' }); } catch {} location.hash = '#guide'; render(); };
    talk.onclick = () => { write(KEYS.followUp, null); window.__openCaptainChat?.('I am still shaken after the emergency.'); render(); };
    later.onclick = () => { write(KEYS.followUp, { at: Date.now() + 60 * 60_000 }); render(); };
    actions.append(safe, still, talk, later);
    body.append(el('strong', '', t.followTitle), el('p', '', t.followText), actions);
    card.append(img, body);
    host.append(card);
  }

  async function refresh() {
    if (stopped || request) return;
    request = new AbortController();
    const timeout = setTimeout(() => request?.abort(), 12000);
    try {
      const res = await fetch('/api/alerts', { cache: 'no-store', signal: request.signal });
      if (!res.ok) throw Error('alerts');
      const payload = await res.json();
      if (!Array.isArray(payload.alerts)) throw Error('alerts');
      if (payload.state === 'ok') { data = { ...payload, fresh: true }; write(KEYS.alerts, { ...payload, fresh: false }); }
      else if (!data) data = payload;
    } catch {
      if (data) data = { ...data, fresh: false };
      else data = { state: 'unavailable', alerts: [] };
    } finally {
      clearTimeout(timeout); request = null;
      render();
    }
  }
  const visible = () => { if (!document.hidden) { refresh(); render(); } };
  document.addEventListener('visibilitychange', visible);
  window.addEventListener('online', refresh);
  timer = setInterval(() => { if (!document.hidden) refresh(); else render(); }, POLL);
  render(); refresh();
  return () => {
    stopped = true; clearInterval(timer); request?.abort();
    document.removeEventListener('visibilitychange', visible);
    window.removeEventListener('online', refresh);
    host.replaceChildren();
  };
}

export function scheduleFollowUp(now = Date.now()) {
  const current = read(KEYS.followUp, null);
  if (!current || current.at > now + FOLLOW_UP_HOURS * 3600_000) write(KEYS.followUp, { at: now + FOLLOW_UP_HOURS * 3600_000 });
}

// ---------- 2 + 3. Danger and stress, then guidance ----------

const HIGH_STRESS = /^(panic|anxiety|anxious|stress|stressed)$/i;
export function assess(result, emotion) {
  const danger = result?.urgency === 'immediate' || Boolean(result?.needs?.includes('rescue'));
  const stress = HIGH_STRESS.test(String(emotion || '')) ? 'high' : 'normal';
  return { danger, stress, mode: danger ? 'danger' : stress === 'high' ? 'panic' : 'calm' };
}

export function emergencyCardText({ hazards = [], people = 1, hurt = 'unsure', place = '', police = false } = {}) {
  const what = hazards.map(h => HAZARD_ZH[h]).filter(Boolean);
  const lines = [
    [police ? '我需要警察協助。' : '我需要緊急救援。', police ? 'I need police help.' : 'I need emergency help.'],
    what.length ? [`狀況：${what.join('、')}。`, `What happened: ${hazards.map(h => HAZARD_EN[h]).filter(Boolean).join(', ')}.`] : null,
    [`我們有 ${people === 4 ? '4 人以上' : people + ' 人'}。`, `We are ${people === 4 ? '4 or more' : people} ${people === 1 ? 'person' : 'people'}.`],
    hurt === 'yes' ? ['有人受傷。', 'Someone is hurt.'] : hurt === 'no' ? ['沒有人受傷。', 'Nobody is hurt.'] : ['不確定有沒有人受傷。', 'Not sure if anyone is hurt.'],
    place ? [`位置：${place}`, 'Location: as shown in Chinese.'] : null,
    ['我是外國人，中文不太好，請說慢一點。', 'I am a foreigner and my Chinese is limited. Please speak slowly.']
  ].filter(Boolean);
  return lines;
}

export function mountTriage(host, lang, result, stepsSection, emotion) {
  injectStyle();
  const t = tx(lang);
  let current = null, breathTimer;
  const police = (result.sources || []).some(s => String(s.url).startsWith('https://english.police.gov.taipei/'));
  const card = { people: 1, hurt: result.hazards?.includes('medical') || result.hazards?.includes('trapped') ? 'yes' : 'unsure', place: '' };

  function render(state) {
    clearInterval(breathTimer);
    host.replaceChildren();
    host.className = 'tr-host';
    host.dataset.mode = state.mode;
    if (stepsSection) stepsSection.hidden = state.mode !== 'calm';
    const check = el('p', 'tr-check');
    check.append(el('strong', '', t.assess + ': '),
      document.createTextNode(`${t.danger} ${state.danger ? t.yes : t.no} · ${t.stress} ${state.stress === 'high' ? t.high : t.normal}`));
    host.append(check);
    if (state.mode === 'danger') renderDanger();
    else if (state.mode === 'panic') renderPanic();
    else host.append(el('p', 'tr-note', t.calmNote));
    if (state.mode !== 'calm' && stepsSection) {
      const all = button(t.showAll, 'text-btn');
      all.onclick = () => { stepsSection.hidden = false; all.remove(); stepsSection.scrollIntoView({ block: 'nearest' }); };
      host.append(all);
    }
  }

  function renderDanger() {
    const number = police ? '110' : '119';
    const call = link(t.callNow(number), 'tel:' + number, 'btn tr-call');
    const important = el('div', 'tr-important');
    important.append(el('h3', '', t.mostImportant));
    const ol = el('ol');
    for (const step of (result.steps || []).slice(0, 2)) ol.append(el('li', '', step));
    important.append(ol);
    const details = el('details', 'tr-card');
    details.append(el('summary', '', police ? t.card110 : t.card119));
    const body = el('div');
    details.append(body);
    const drawCard = () => {
      body.replaceChildren();
      const lines = emergencyCardText({ hazards: result.hazards, police, ...card });
      const zh = el('div', 'tr-zh'); zh.lang = 'zh-Hant';
      for (const [cn, en] of lines) { const row = el('p'); row.append(el('strong', '', cn), el('small', '', en)); zh.append(row); }
      const people = el('div', 'tr-chips');
      people.append(el('span', '', t.people));
      for (const n of [1, 2, 3, 4]) {
        const b = button(n === 4 ? '4+' : String(n), 'chip'); b.setAttribute('aria-pressed', String(card.people === n));
        b.onclick = () => { card.people = n; drawCard(); }; people.append(b);
      }
      const hurt = el('div', 'tr-chips');
      hurt.append(el('span', '', t.injured));
      for (const [id, label] of [['yes', t.hurtYes], ['no', t.hurtNo], ['unsure', t.hurtUnsure]]) {
        const b = button(label, 'chip'); b.setAttribute('aria-pressed', String(card.hurt === id));
        b.onclick = () => { card.hurt = id; drawCard(); }; hurt.append(b);
      }
      const actions = el('div', 'aa-actions');
      const where = button(t.addLocation);
      const status = el('small'); status.setAttribute('role', 'status');
      where.onclick = async () => {
        status.textContent = t.locating;
        try {
          const coords = await locate({ enableHighAccuracy: true, maximumAge: 0 });
          let near = '';
          try {
            const n = nearestShelters(await loadShelters(), coords.latitude, coords.longitude, 1)[0];
            if (n && n.km < 2) near = `（附近：${n.row[0]}，${fullAddress(n.row)}）`;
          } catch {}
          card.place = `GPS ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}${near}`;
          drawCard();
          body.querySelector('[role=status]').textContent = t.locationAdded;
        } catch { status.textContent = t.noLocation; }
      };
      actions.append(where);
      if (canSpeak()) {
        const say = button(t.readZh);
        say.onclick = () => speakGuidance(lines.map(([cn]) => cn).join(' '), 'zh');
        actions.append(say);
      }
      body.append(el('p', 'tr-note', t.cardHint), zh, people, hurt, actions, status);
    };
    drawCard();
    host.append(call, important, details);
  }

  function renderPanic() {
    const calm = el('div', 'tr-calm');
    const img = el('img'); img.src = './assets/captain-cat-calm.png'; img.alt = ''; img.width = 64; img.height = 64;
    const text = el('div');
    const breath = el('p', 'tr-breath'); breath.setAttribute('aria-live', 'polite');
    const start = button(t.breathe);
    start.onclick = () => {
      let tick = 0; start.disabled = true; clearInterval(breathTimer);
      const step = () => {
        const inPhase = tick % 10 < 4;
        breath.textContent = inPhase ? t.breatheIn : t.breatheOut;
        breath.dataset.phase = inPhase ? 'in' : 'out';
        if (++tick > 30) { clearInterval(breathTimer); breath.textContent = t.breatheDone; delete breath.dataset.phase; start.disabled = false; }
      };
      step(); breathTimer = setInterval(step, 1000);
    };
    text.append(el('h3', '', t.calmTitle), el('p', '', t.calmText), start, breath, link(t.support1925, 'tel:1925', 'text-btn'));
    calm.append(img, text);
    const steps = result.steps || [];
    let i = 0;
    const one = el('div', 'tr-one');
    const drawStep = () => {
      one.replaceChildren(el('small', '', t.oneStep(i + 1, steps.length)), el('p', 'tr-step', steps[i]));
      if (i < steps.length - 1) { const next = button(t.next, 'btn btn-primary'); next.onclick = () => { i++; drawStep(); }; one.append(next); }
      else one.append(el('small', '', t.done));
    };
    if (steps.length) drawStep();
    host.append(calm, one);
  }

  const update = emotionNow => {
    const state = assess(result, emotionNow);
    if (current && current.mode === state.mode && current.stress === state.stress) return;
    current = state;
    if (state.mode !== 'calm') scheduleFollowUp();
    render(state);
  };
  update(emotion);
  return { update, dispose: () => { clearInterval(breathTimer); stopGuidance(); } };
}

// ---------- 4. Get to safety ----------

export function mountSafePlaces(host, lang, result) {
  injectStyle();
  const t = tx(lang);
  const hazard = ['tsunami', 'flood', 'landslide', 'earthquake', 'fire', 'typhoon'].find(h => result?.hazards?.includes(h)) || 'other';
  host.className = 'card stack sp-host';
  host.replaceChildren();
  const list = el('ul', 'sp-list');
  const status = el('p', 'hint'); status.setAttribute('role', 'status');
  const find = button(t.findNearest, 'btn btn-primary');
  find.onclick = async () => {
    status.textContent = t.locating; find.disabled = true;
    try {
      const [coords, rows] = await Promise.all([locate({ enableHighAccuracy: true }), loadShelters()]);
      list.replaceChildren();
      for (const { row, km } of nearestShelters(rows, coords.latitude, coords.longitude, 3)) {
        const li = el('li');
        li.append(el('strong', '', row[0]), el('small', '', [fullAddress(row), t.straight(km.toFixed(1), dirOf(bearingDegrees(coords.latitude, coords.longitude, row[3], row[4])))].join(' · ')), shelterActions(row, lang));
        list.append(li);
      }
      status.textContent = t.listingNote;
    } catch { status.textContent = t.noLocation; }
    finally { find.disabled = false; }
  };
  const more = el('div', 'aa-actions');
  more.append(link(t.searchAll, '#shelters', 'btn'), link(t.talkLocal, '#bridge', 'btn'), link(t.family, '#connect', 'btn'));
  host.append(el('h3', '', t.safetyTitle), el('p', 'sp-advice', t.hazardAdvice[hazard]), find, status, list, more, el('small', 'hint', t.directionsNote));
  return () => {};
}

// Buttons for one shelter row [name, area, address, lat, lon]: used in results, the shelter list and the map.
export function directionsUrl(lat, lon) {
  return `https://www.google.com/maps/dir/?api=1&destination=${Number(lat).toFixed(6)},${Number(lon).toFixed(6)}&travelmode=walking`;
}
export function shelterActions(row, lang = 'en') {
  injectStyle();
  const t = tx(lang);
  const wrap = el('div', 'sp-actions');
  if (!Number.isFinite(row?.[3]) || !Number.isFinite(row?.[4])) return wrap;
  const go = link(t.directions, directionsUrl(row[3], row[4]), 'btn sp-btn', true);
  const compass = button(t.compass, 'btn sp-btn');
  compass.onclick = () => openCompass(row, lang);
  const zh = button(t.chinese, 'btn sp-btn');
  zh.onclick = () => openChineseCard(row, lang);
  wrap.append(go, compass, zh);
  loadShelters().then(() => {
    if (!isSuspectShelter(row)) return;
    go.href = searchUrl(row);
    compass.remove();
    wrap.append(el('small', 'sp-warn', t.suspect));
  }).catch(() => {});
  return wrap;
}
export function searchUrl(row) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${row[0]} ${fullAddress(row)}`)}`;
}

function dialog(title, lang) {
  injectStyle();
  const d = el('dialog', 'sp-dialog');
  const close = button(tx(lang).close, 'btn');
  d.append(el('h2', '', title));
  const body = el('div', 'stack');
  d.append(body, close);
  document.body.append(d);
  const cleanup = [];
  close.onclick = () => d.close();
  d.addEventListener('close', () => { cleanup.forEach(f => f()); d.remove(); });
  d.showModal();
  return { body, onClose: f => cleanup.push(f) };
}

function openChineseCard(row, lang) {
  const t = tx(lang);
  const { body, onClose } = dialog(t.chinese, lang);
  const zh = el('div', 'sp-zh'); zh.lang = 'zh-Hant';
  zh.append(el('p', 'sp-ask', '請問怎麼去這裡？'), el('p', 'sp-name', row[0]), el('p', 'sp-addr', fullAddress(row)));
  body.append(zh, el('small', '', t.askWay));
  if (canSpeak()) {
    const say = button(t.readZh);
    say.onclick = () => speakGuidance(`請問怎麼去這裡？${row[0]}，${fullAddress(row)}`, 'zh');
    body.append(say);
    onClose(stopGuidance);
  }
}

function openCompass(row, lang) {
  const t = tx(lang);
  const { body, onClose } = dialog(`${t.compassTitle} ${row[0]}`, lang);
  const arrow = el('div', 'sp-arrow', '↑'); arrow.setAttribute('aria-hidden', 'true');
  const north = el('div', 'sp-north', 'N');
  const dial = el('div', 'sp-dial'); dial.append(north, arrow);
  const info = el('p', 'sp-info', t.compassWaiting); info.setAttribute('role', 'status');
  const headingNote = el('small', 'hint', t.compassNoHeading);
  body.append(dial, info, headingNote, el('small', 'hint', t.compassNote), link(t.directions, directionsUrl(row[3], row[4]), 'btn', true));
  let bearing = null, heading = null, watch = null;
  const draw = () => {
    if (bearing === null) return;
    const turn = heading === null ? bearing : bearing - heading;
    arrow.style.transform = `rotate(${turn}deg)`;
    north.style.transform = `rotate(${heading === null ? 0 : -heading}deg) translateY(-62px)`;
  };
  if (navigator.geolocation) {
    watch = navigator.geolocation.watchPosition(({ coords }) => {
      const km = distanceKm(coords.latitude, coords.longitude, row[3], row[4]);
      bearing = bearingDegrees(coords.latitude, coords.longitude, row[3], row[4]);
      info.textContent = km < 0.05 ? t.arrived : `${t.straight(km < 1 ? km.toFixed(2) : km.toFixed(1), `${dirOf(bearing)} ${Math.round(bearing)}°`)} · ${t.accuracy(Math.round(coords.accuracy))}`;
      draw();
    }, () => { info.textContent = t.noLocation; }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  } else info.textContent = t.noLocation;
  const orient = e => {
    const h = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : (e.absolute && typeof e.alpha === 'number' ? 360 - e.alpha : null);
    if (h === null) return;
    heading = h; headingNote.hidden = true; draw();
  };
  const listen = () => {
    window.addEventListener('deviceorientationabsolute', orient);
    window.addEventListener('deviceorientation', orient);
  };
  // iOS asks for permission, and only after a tap; the Compass button was that tap.
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    DeviceOrientationEvent.requestPermission().then(r => { if (r === 'granted') listen(); }).catch(() => {});
  } else listen();
  onClose(() => {
    if (watch !== null) navigator.geolocation.clearWatch(watch);
    window.removeEventListener('deviceorientationabsolute', orient);
    window.removeEventListener('deviceorientation', orient);
  });
}

// ---------- Styles (kept here so style.css does not change) ----------

let styled = false;
function injectStyle() {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const s = document.createElement('style');
  s.dataset.module = 'disaster-flow';
  s.textContent = `
.aa-host{display:grid;gap:8px;margin-top:10px}
.aa-host:empty{display:none}
.aa-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel);color:var(--ink)}
.aa-bar[data-level=act]{border-color:#b3261e;background:#fdecea}.aa-bar[data-level=prepare]{border-color:#c25e00;background:#fff3e0}.aa-bar[data-level=watch]{border-color:#a07800;background:#fff9db}
[data-theme=dark] .aa-bar[data-level]:not([data-level=none]){background:var(--panel-soft)}
.aa-dot{width:10px;height:10px;border-radius:50%;background:#4c8b5a;flex:none}
.aa-bar[data-level=act] .aa-dot{background:#b3261e}.aa-bar[data-level=prepare] .aa-dot{background:#c25e00}.aa-bar[data-level=watch] .aa-dot{background:#c9a000}
.aa-summary{font-weight:700;display:inline-flex;align-items:center;gap:8px}.aa-time,.aa-meta{color:var(--muted)}
.aa-picker{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}.aa-picker select{min-height:40px;max-width:100%}
.aa-list{display:grid;gap:8px}
.aa-card{border:1px solid var(--line);border-left:6px solid #c9a000;border-radius:12px;padding:10px 14px;background:var(--panel);color:var(--ink);display:grid;gap:4px}
.aa-card[data-level=act]{border-left-color:#b3261e}.aa-card[data-level=prepare]{border-left-color:#c25e00}
.aa-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.aa-badge{font-size:.8rem;font-weight:700;padding:2px 8px;border-radius:999px;background:#fff1b8;color:#5c4400}
.aa-card[data-level=act] .aa-badge,.aa-ask[data-level=act] .aa-badge{background:#b3261e;color:#fff}.aa-card[data-level=prepare] .aa-badge{background:#c25e00;color:#fff}
.aa-todo,.aa-card p{margin:0}.aa-original p{margin:6px 0 0}
.aa-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.aa-note{margin:0;font-size:.9rem;color:var(--secondary)}
.aa-ask{display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:14px;border:2px solid #c25e00;background:var(--panel);color:var(--ink)}
.aa-ask[data-level=act]{border-color:#b3261e}.aa-follow{border-color:var(--primary)}
.aa-ask img{flex:none;border-radius:50%}.aa-ask p{margin:4px 0 8px}
.tr-host{display:grid;gap:10px;margin:12px 0}
.tr-check{margin:0;font-size:.9rem;color:var(--secondary)}
.sp-warn{flex-basis:100%;color:var(--emergency)}
.tr-host a.btn.tr-call{display:block;text-align:center;font-size:1.25rem;padding:16px;background:var(--emergency);color:var(--on-emergency);border-color:var(--emergency)}
.tr-important{border:2px solid var(--emergency);border-radius:14px;padding:10px 14px}.tr-important h3{margin:0 0 4px}.tr-important li{font-size:1.05rem;margin:4px 0}
.tr-card{border:1px solid var(--line);border-radius:14px;padding:10px 14px;background:var(--panel-soft)}
.tr-card summary{font-weight:700;cursor:pointer;color:var(--ink)}
.tr-zh{background:var(--panel);border-radius:12px;padding:10px 12px;margin:8px 0}.tr-zh p{margin:0 0 8px;display:grid}.tr-zh strong{font-size:1.3rem;line-height:1.35}.tr-zh small{color:var(--muted)}
.tr-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.tr-chips .chip[aria-pressed=true]{background:var(--primary-solid);color:var(--on-primary)}
.tr-note{margin:0;color:var(--secondary)}
.tr-calm{display:flex;gap:12px;align-items:flex-start;border-radius:14px;padding:12px 14px;background:var(--panel-soft)}.tr-calm h3{margin:0}.tr-calm p{margin:4px 0 8px}
.tr-breath{font-size:1.3rem;font-weight:700;min-height:1.6em;transition:transform 4s ease}.tr-breath[data-phase=in]{transform:scale(1.12)}
.tr-one{border:1px solid var(--line);border-radius:14px;padding:12px 14px;display:grid;gap:8px}.tr-step{font-size:1.15rem;margin:0}
.sp-host{margin-top:12px}.sp-host h3{margin:0}.sp-advice{font-weight:600;margin:0}
.sp-list{list-style:none;padding:0;margin:0;display:grid;gap:10px}.sp-list li{display:grid;gap:4px;border-bottom:1px solid var(--line);padding-bottom:10px}
.sp-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.sp-btn{min-height:36px;padding:6px 12px;font-size:.9rem}
.maplibregl-popup-content .sp-actions{margin-top:8px}
.sp-dialog{max-width:min(440px,92vw);width:100%;border:1px solid var(--line);border-radius:18px;padding:18px;background:var(--panel);color:var(--ink)}
.sp-dialog::backdrop{background:rgba(0,0,0,.45)}.sp-dialog h2{margin-top:0;font-size:1.2rem}
.sp-zh{text-align:center;background:var(--panel-soft);border-radius:14px;padding:16px}.sp-zh p{margin:6px 0}
.sp-ask{font-size:1.6rem;font-weight:800}.sp-name{font-size:1.4rem;font-weight:700}.sp-addr{font-size:1.15rem}
.sp-dial{position:relative;width:180px;height:180px;margin:8px auto;border-radius:50%;border:3px solid var(--line);display:grid;place-items:center}
.sp-arrow{font-size:96px;line-height:1;color:var(--emergency);transition:transform .3s ease}
.sp-north{position:absolute;font-weight:800;transform:translateY(-62px)}
.sp-info{text-align:center;font-weight:700}
@media (prefers-reduced-motion:reduce){.tr-breath,.sp-arrow{transition:none}}
`;
  document.head.append(s);
}
