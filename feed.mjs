const sources = {
  cwa: 'https://www.cwa.gov.tw/rss/Data/cwa_warning.xml',
  cna: 'https://feeds.feedburner.com/rsscna/social',
  usgs: 'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&eventtype=earthquake&minlatitude=21&maxlatitude=26.5&minlongitude=118&maxlongitude=123&orderby=time&limit=80'
};
const publishers = { cwa: 'cwa.gov.tw', cna: 'cna.com.tw' };
const disaster = /地震|海嘯|豪雨|大雨|颱風|土石流|崩塌|落石|火災|火警|淹水|山難|洪水|堰塞湖|災害|水災|撤離|搜救|強風|寒流|雷雨/;
const localPlace = /臺灣|全臺|北臺|南臺|東臺|中臺|臺北|新北|基隆|桃園|新竹|苗栗|臺中|彰化|南投|雲林|嘉義|臺南|高雄|屏東|宜蘭|花蓮|臺東|澎湖|金門|連江|馬祖|永和|中和|板橋|新店|汐止|新莊|淡水|三重|蘆洲|梨山|太魯閣|玉山|阿里山|合歡山|恆春|蘭嶼|綠島/;
const abroad = /海外|國外|日本|美國|中國|大陸|香港|韓國|美西|東南亞|菲律賓|越南|緬甸|泰國|印尼|印度|巴基斯坦|尼泊爾|土耳其|阿富汗|紐西蘭|澳洲|加拿大|英國|法國|德國|義大利|西班牙|墨西哥|智利|東京|北海道|沖繩|福建|廣東|四川/;
const exercise = /演練|演習|模擬|周年|週年|紀念/;

export function isTaiwanDisasterNews(title) {
  const normalized = title.replaceAll('台','臺');
  return disaster.test(normalized) && localPlace.test(normalized) && !abroad.test(normalized) && !exercise.test(normalized);
}

function field(xml, tag) {
  const raw = xml.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'i'))?.[1] || '';
  return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
}

export function parseBulletins(xml, id) {
  if (!/<rss\b/i.test(xml) || !/<channel\b/i.test(xml) || !/<\/rss\s*>/i.test(xml)) throw Error('Invalid RSS');
  const rows = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)];
  const valid = [];
  for (const [, body] of rows) {
    const title = field(body, 'title');
    const rawUrl = field(body, 'feedburner:origLink') || field(body, 'link');
    const date = field(body, 'pubDate') || field(body, 'dc:date');
    // Some CWA RSS entries use Taiwan wall time without a numeric UTC offset.
    const localTime = date.match(/^(\d{4})[-/](\d\d?)[-/](\d\d?)\s+(\d\d?):(\d\d)(?::(\d\d))?$/);
    const issued = localTime ? Date.parse(localTime[1] + '-' + localTime[2].padStart(2,'0') + '-' + localTime[3].padStart(2,'0') + 'T' + localTime[4].padStart(2,'0') + ':' + localTime[5] + ':' + (localTime[6] || '00') + '+08:00') : Date.parse(date);
    let url;
    try { url = new URL(rawUrl, sources[id]); } catch { continue; }
    const domain = publishers[id];
    if (!rawUrl || !title || !Number.isFinite(issued) || !/^https?:$/.test(url.protocol) ||
        !(url.hostname === domain || url.hostname.endsWith('.' + domain))) continue;
    url.protocol = 'https:';
    valid.push({title: title.slice(0, 360), url: url.href, issuedAt: new Date(issued).toISOString()});
  }
  if (rows.length && !valid.length) throw Error('Unrecognized RSS records');
  return valid.filter(x => id !== 'cna' || isTaiwanDisasterNews(x.title))
    .sort((a,b) => b.issuedAt.localeCompare(a.issuedAt)).slice(0,5);
}

export function parseQuakes(data) {
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) throw Error('Invalid GeoJSON');
  return data.features.filter(f => /\bTaiwan\b/i.test(f?.properties?.place || f?.properties?.title || ''))
    .slice(0,5).map(({properties:p}) => {
    const url = new URL(p.url);
    if (url.origin !== 'https://earthquake.usgs.gov' || !p.title || !Number.isFinite(p.time)) throw Error('Invalid earthquake');
    return {title:String(p.title).slice(0,360), url:url.href, issuedAt:new Date(p.time).toISOString()};
  });
}

export async function collectFeeds(fetcher = fetch) {
  const results = await Promise.all(Object.entries(sources).map(async ([id,url]) => {
    try {
      const res = await fetcher(url,{signal: AbortSignal.timeout(7000)});
      if (!res.ok) throw Error('Upstream unavailable');
      const items = id === 'usgs' ? parseQuakes(await res.json()) : parseBulletins(await res.text(), id);
      return {id, fetchedAt:new Date().toISOString(), items, state:'ok'};
    } catch {
      return {id, fetchedAt:null, items:[], state:'unavailable'};
    }
  }));
  return {sources: results};
}

let currentRequest;
let expires = 0;
export async function handleFeed(req, res) {
  if (req.url.split('?')[0] !== '/api/updates') return false;
  if (!['GET','HEAD'].includes(req.method)) {
    res.writeHead(405,{Allow:'GET, HEAD'}); res.end(); return true;
  }
  if (!currentRequest || Date.now() >= expires) {
    currentRequest = collectFeeds();
    expires = Date.now() + 60000;
  }
  const body = JSON.stringify(await currentRequest);
  res.writeHead(200, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(req.method === 'HEAD' ? undefined : body);
  return true;
}
