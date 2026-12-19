// Official disaster alerts from the NCDR public CAP feed, filtered by county.
export const FEED_URL = 'https://alerts.ncdr.nat.gov.tw/RssAtomFeed.ashx';
// Pure functions: the server parses the feed with them, the page filters and explains with them.

export const FEED_HOME = 'https://alerts.ncdr.nat.gov.tw/';

// zh: official name, stem: shorter form used in bulletins ("新北地區", "臺北山區").
export const COUNTIES = [
  { zh: '臺北市', stem: '臺北', en: 'Taipei City', vi: 'Thành phố Đài Bắc' },
  { zh: '新北市', stem: '新北', en: 'New Taipei City', vi: 'Thành phố Tân Bắc' },
  { zh: '基隆市', stem: '基隆', en: 'Keelung City', vi: 'Thành phố Cơ Long' },
  { zh: '桃園市', stem: '桃園', en: 'Taoyuan City', vi: 'Thành phố Đào Viên' },
  { zh: '新竹市', stem: '新竹', en: 'Hsinchu City', vi: 'Thành phố Tân Trúc' },
  { zh: '新竹縣', stem: '新竹', en: 'Hsinchu County', vi: 'Huyện Tân Trúc' },
  { zh: '苗栗縣', stem: '苗栗', en: 'Miaoli County', vi: 'Huyện Miêu Lật' },
  { zh: '臺中市', stem: '臺中', en: 'Taichung City', vi: 'Thành phố Đài Trung' },
  { zh: '彰化縣', stem: '彰化', en: 'Changhua County', vi: 'Huyện Chương Hóa' },
  { zh: '南投縣', stem: '南投', en: 'Nantou County', vi: 'Huyện Nam Đầu' },
  { zh: '雲林縣', stem: '雲林', en: 'Yunlin County', vi: 'Huyện Vân Lâm' },
  { zh: '嘉義市', stem: '嘉義', en: 'Chiayi City', vi: 'Thành phố Gia Nghĩa' },
  { zh: '嘉義縣', stem: '嘉義', en: 'Chiayi County', vi: 'Huyện Gia Nghĩa' },
  { zh: '臺南市', stem: '臺南', en: 'Tainan City', vi: 'Thành phố Đài Nam' },
  { zh: '高雄市', stem: '高雄', en: 'Kaohsiung City', vi: 'Thành phố Cao Hùng' },
  { zh: '屏東縣', stem: '屏東', en: 'Pingtung County', vi: 'Huyện Bình Đông' },
  { zh: '宜蘭縣', stem: '宜蘭', en: 'Yilan County', vi: 'Huyện Nghi Lan' },
  { zh: '花蓮縣', stem: '花蓮', en: 'Hualien County', vi: 'Huyện Hoa Liên' },
  { zh: '臺東縣', stem: '臺東', en: 'Taitung County', vi: 'Huyện Đài Đông' },
  { zh: '澎湖縣', stem: '澎湖', en: 'Penghu County', vi: 'Huyện Bành Hồ' },
  { zh: '金門縣', stem: '金門', en: 'Kinmen County', vi: 'Huyện Kim Môn' },
  { zh: '連江縣', stem: '連江', en: 'Lienchiang County (Matsu)', vi: 'Huyện Liên Giang (Mã Tổ)' }
];
const ISLANDS = [['綠島', '臺東縣'], ['蘭嶼', '臺東縣'], ['馬祖', '連江縣'], ['小琉球', '屏東縣'], ['琉球鄉', '屏東縣']];
const WHOLE_TAIWAN = /全臺|全國|臺灣各地|全台/;

const normalize = text => String(text ?? '').normalize('NFKC').replaceAll('台', '臺');

// Every county a bulletin names. "新竹地區" names both Hsinchu City and County.
export function countiesIn(text) {
  const s = normalize(text);
  if (WHOLE_TAIWAN.test(s)) return COUNTIES.map(c => c.zh);
  const found = new Set();
  for (const c of COUNTIES) {
    if (s.includes(c.zh) || new RegExp(c.stem + '(?![市縣])').test(s)) found.add(c.zh);
  }
  for (const [island, county] of ISLANDS) if (s.includes(island)) found.add(county);
  return COUNTIES.map(c => c.zh).filter(zh => found.has(zh));
}

export const countyFromArea = area => countiesIn(area)[0] || null;

// How urgent the alert is: act (red), prepare (orange) or watch (yellow).
export function levelOf(category, summary) {
  const s = normalize(summary);
  switch (category) {
    case '海嘯': return 'act';
    case '颱風': return /陸上/.test(s) ? 'act' : 'prepare';
    case '降雨': return /超大豪雨|大豪雨/.test(s) ? 'act' : /豪雨/.test(s) ? 'prepare' : 'watch';
    case '淹水': return /一級/.test(s) ? 'act' : 'prepare';
    case '淹水感測': case '河川高水位': case '水庫放流': return 'prepare';
    case '土石流': return /紅色/.test(s) ? 'act' : 'prepare';
    case '地震': {
      const max = Math.max(0, ...[...s.matchAll(/([1-7])級/g)].map(m => Number(m[1])));
      return max >= 5 ? 'act' : max === 4 ? 'prepare' : 'watch';
    }
    default: return 'watch';
  }
}

// The hazard name the field guide (engine.mjs) understands, for "I need help".
export function hazardOf(category) {
  if (['降雨', '颱風', '強風'].includes(category)) return 'typhoon';
  if (['淹水', '淹水感測', '河川高水位', '水庫放流'].includes(category)) return 'flood';
  if (category === '土石流') return 'landslide';
  if (category === '地震') return 'earthquake';
  if (category === '海嘯') return 'tsunami';
  return null;
}

// Plain-language meaning and general advice. The advice is SafeReady's, not part of the alert.
const MEANING = {
  '降雨': { en: ['Heavy rain is possible.', 'Stay away from rivers, streams and mountain roads. Low areas may flood, and slopes may drop rocks.'], vi: ['Có thể có mưa lớn.', 'Tránh xa sông, suối và đường núi. Vùng trũng có thể ngập, sườn dốc có thể có đá lở.'] },
  '強風': { en: ['Strong winds are likely.', 'Secure loose objects. Take care on the coast, on bridges and on mountain roads.'], vi: ['Có thể có gió mạnh.', 'Cất gọn đồ dễ bay. Cẩn thận ở bờ biển, trên cầu và đường núi.'] },
  '颱風': { en: ['A typhoon warning is in effect.', 'Prepare water, food, medicine and a charged phone. Stay indoors when the wind picks up, and follow evacuation orders.'], vi: ['Đang có cảnh báo bão.', 'Chuẩn bị nước, thức ăn, thuốc và sạc đầy điện thoại. Ở trong nhà khi gió mạnh lên và làm theo lệnh sơ tán.'] },
  '淹水': { en: ['Flooding is possible nearby.', 'Avoid low roads, underpasses and riverbanks. Move to higher ground if water starts rising.'], vi: ['Có thể ngập ở gần đây.', 'Tránh đường trũng, hầm chui và bờ sông. Lên chỗ cao nếu nước bắt đầu dâng.'] },
  '土石流': { en: ['Debris flows are possible.', 'If you are told to evacuate, leave right away. Stay away from streams and steep slopes.'], vi: ['Có thể có lũ bùn đá.', 'Nếu được yêu cầu sơ tán, hãy đi ngay. Tránh xa khe suối và sườn dốc.'] },
  '地震': { en: ['An earthquake was felt.', 'Expect aftershocks. Check for injuries and damage before going back inside.'], vi: ['Vừa có động đất.', 'Có thể có dư chấn. Kiểm tra người bị thương và hư hại trước khi vào lại trong nhà.'] },
  '海嘯': { en: ['Tsunami warning.', 'Leave the coast now. Go inland or uphill and do not return until officials say it is safe.'], vi: ['Cảnh báo sóng thần.', 'Rời bờ biển ngay. Đi vào sâu trong đất liền hoặc lên cao, chỉ quay lại khi chính quyền cho phép.'] },
  '道路封閉': { en: ['A road is closed.', 'Check your route before you travel.'], vi: ['Có đường bị đóng.', 'Kiểm tra lộ trình trước khi đi.'] },
  '停班停課': { en: ['Work or classes are suspended.', 'Stay home if you can and check your school or employer’s notice.'], vi: ['Nghỉ làm hoặc nghỉ học.', 'Ở nhà nếu có thể và xem thông báo của trường hoặc nơi làm việc.'] },
  '低溫': { en: ['Cold weather.', 'Keep warm, and check on older people. Do not use gas heaters in closed rooms.'], vi: ['Trời lạnh.', 'Giữ ấm và để ý người lớn tuổi. Không dùng lò sưởi gas trong phòng kín.'] },
  '高溫': { en: ['Hot weather.', 'Drink water and avoid the midday sun.'], vi: ['Trời nóng.', 'Uống nhiều nước và tránh nắng buổi trưa.'] },
  '濃霧': { en: ['Dense fog.', 'Drive slowly, and check ferry and flight times.'], vi: ['Sương mù dày.', 'Lái xe chậm, kiểm tra giờ tàu thuyền và chuyến bay.'] },
  other: { en: ['Official alert.', 'Read the original alert below.'], vi: ['Cảnh báo chính thức.', 'Đọc nội dung gốc bên dưới.'] }
};
MEANING['淹水感測'] = MEANING['河川高水位'] = MEANING['水庫放流'] = MEANING['淹水'];

export function explain(alert, lang = 'en') {
  const entry = MEANING[alert.category] || MEANING.other;
  const [what, todo] = entry[lang === 'vi' ? 'vi' : 'en'];
  return { what, todo };
}

function field(xml, tag) {
  const raw = xml.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'i'))?.[1] || '';
  return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
}

// "2026/12/19 下午 11:00:00" is Taiwan wall time.
export function parseTaiwanTime(text) {
  const s = String(text || '').trim();
  const m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})\s+(上午|下午)?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) { const t = Date.parse(s); return Number.isFinite(t) ? t : NaN; }
  let hour = Number(m[5]) % 12;
  if (m[4] === '下午') hour += 12;
  if (!m[4]) hour = Number(m[5]);
  const pad = n => String(n).padStart(2, '0');
  return Date.parse(`${m[1]}-${pad(m[2])}-${pad(m[3])}T${pad(hour)}:${m[6]}:${m[7] || '00'}+08:00`);
}

// Alerts about the same thing share a key, so a newer update or a cancellation replaces the older one.
function sameThing(category, author, summary) {
  const s = normalize(summary);
  if (category === '道路封閉') return category + '|' + s.split('。')[0];
  if (author === '中央氣象署') return category + '|' + author;
  const place = s.match(/([\u4e00-\u9fff]{2}[縣市])\s*([\u4e00-\u9fff]{1,3}?[鄉鎮區市])?/);
  const county = countiesIn(s)[0];
  if (county && place) return category + '|' + county + (place[2] || '');
  return category + '|' + s.replace(/^[\d/:\s]+/, '').replace(/^水利署訊[:：]?\s*/, '').slice(0, 15);
}

const SAFE_HOSTS = /(^|\.)ncdr\.nat\.gov\.tw$/;

export function parseNcdrFeed(xml, now = Date.now()) {
  if (!/<feed\b/i.test(xml) || !/<\/feed\s*>/i.test(xml)) throw Error('Invalid Atom feed');
  const entries = [...String(xml).matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)].map(([, body]) => {
    const category = (body.match(/<category\b[^>]*\bterm="([^"]*)"/i)?.[1] || field(body, 'title')).trim();
    const author = field(body.match(/<author\b[^>]*>([\s\S]*?)<\/author>/i)?.[1] || '', 'name');
    const summary = field(body, 'summary').replace(/\s+/g, ' ').slice(0, 600);
    let url = '';
    try {
      const href = body.match(/<link\b[^>]*\bhref="([^"]*)"/i)?.[1] || '';
      const u = new URL(href.replace(/&amp;/g, '&'));
      if (/^https?:$/.test(u.protocol) && SAFE_HOSTS.test(u.hostname)) { u.protocol = 'https:'; url = u.href; }
    } catch {}
    return {
      id: field(body, 'id').slice(0, 120), category: category.slice(0, 20), author: author.slice(0, 40), summary, url,
      status: field(body, 'cap:status'), msgType: field(body, 'cap:msgType'),
      updated: Date.parse(field(body, 'updated')), effective: parseTaiwanTime(field(body, 'cap:effective')),
      expires: parseTaiwanTime(field(body, 'cap:expires'))
    };
  }).filter(e => e.id && e.category && e.summary && Number.isFinite(e.updated) && (!e.status || e.status === 'Actual'));

  const latest = new Map();
  for (const e of entries.sort((a, b) => b.updated - a.updated)) {
    const key = sameThing(e.category, e.author, e.summary);
    if (!latest.has(key)) latest.set(key, e);
  }
  return [...latest.values()]
    .filter(e => e.msgType !== 'Cancel' && (!Number.isFinite(e.expires) || e.expires > now))
    .map(e => ({
      id: e.id, category: e.category, author: e.author, summary: e.summary, url: e.url || FEED_HOME,
      counties: countiesIn(e.summary), level: levelOf(e.category, e.summary), hazard: hazardOf(e.category),
      updated: new Date(e.updated).toISOString(), expires: Number.isFinite(e.expires) ? new Date(e.expires).toISOString() : null
    }))
    .sort((a, b) => rank(b.level) - rank(a.level) || b.updated.localeCompare(a.updated));
}

export const rank = level => ({ act: 3, prepare: 2, watch: 1 }[level] || 0);

export function alertsFor(alerts, county) {
  return (alerts || []).filter(a => county && a.counties.includes(county));
}
