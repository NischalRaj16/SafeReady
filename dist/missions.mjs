// ISO 3166-1 regions, plus Kosovo and the additional entities listed by Taiwan MOFA.
const iso = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`;
export const regionCodes = [...iso.split(' '),'XK','EU','SOMALILAND'];
const aliases = {US:'USA U.S. America 美國 美国', GB:'UK U.K. Britain 英國 英国', CN:'mainland China PRC 中國大陸 中国大陆', TW:'Taiwan ROC 臺灣 台灣 台湾', KR:'Republic of Korea 韓國 南韓', KP:'DPRK North Korea 北韓', TR:'Turkey Türkiye 土耳其', VA:'Holy See Vatican 梵蒂岡 教廷', MM:'Burma Myanmar 緬甸', PS:'Palestine Palestinian Territories 巴勒斯坦', CI:"Ivory Coast Côte d’Ivoire", KN:'Saint Christopher and Nevis', SZ:'Swaziland Eswatini', CV:'Cape Verde', CD:'DRC DR Congo', CG:'Republic of the Congo', LA:'Lao PDR Laos', MO:'Macau Macao 澳門', TL:'East Timor', CZ:'Czech Republic Czechia', MK:'Macedonia'};
const mofa = 'https://data.gov.tw/en/datasets/6120';
const nia = 'https://www.immigration.gov.tw/5475/5478/6928/6940/204896/204917/cp_news';

function fold(s) {
  return s.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[.’']/g,'').toLowerCase().trim();
}

export function makeRegionIndex(lang = 'en') {
  const namesEn = new Intl.DisplayNames('en', {type:'region'});
  const namesZh = new Intl.DisplayNames('zh-Hant-TW', {type:'region'});
  return regionCodes.map(code => {
    const en = code === 'SOMALILAND' ? 'Somaliland' : namesEn.of(code);
    const zh = code === 'SOMALILAND' ? '索馬利蘭' : namesZh.of(code);
    return {code, label:lang === 'zh' ? zh : en, keys:[code,en,zh,...(aliases[code] || '').split(' ')].map(fold)};
  }).sort((a,b) => a.label.localeCompare(b.label, lang === 'zh' ? 'zh-TW' : 'en'));
}
export function findRegions(index, query) {
  const term = fold(query);
  return index.filter(row => row.keys.some(key => key.includes(term)));
}

const messages = {
  en:{
    search:'Find an office in Taiwan', intro:'Search by your passport country or territory. Use 119 for immediate fire, medical or rescue help and 110 for police.',
    query:'Search country or territory', example:'e.g. India, Japan, US', country:'Country or territory', choose:'Choose a country or territory',
    noMatch:'No matches. Try another spelling or a two-letter country code.',
    loading:'Loading the saved directory…', failed:'The saved directory could not be loaded.', retry:'Try again',
    directory:'Taiwan MOFA directory', checked:'Directory snapshot checked', offices:'Offices listed by Taiwan MOFA',
    purpose:'The list includes trade and cultural offices. Ask the office which consular services it provides.',
    noOffice:'Taiwan MOFA lists no local office for this entry in the saved directory. Contact the consular service of your passport-issuing authority to find the office covering Taiwan.',
    line:'Office telephone', official:'Office website', hotline:'Emergency consular assistance', verified:'Official emergency contact source',
    noHotline:'An emergency consular phone has not been verified for this entry. Check with the office or your passport-issuing authority for its duty officer.',
    source:'Data provided by Taiwan Ministry of Foreign Affairs under the Open Government Data License, version 1.0.',
    license:'Data licence', hotline1990:'1990 · Foreigners in Taiwan information line', hotlineSource:'National Immigration Agency', taiwan:'For assistance in Taiwan, call the local emergency service for your situation.',
  },
  zh:{
    search:'查詢駐臺機構', intro:'依護照簽發國家或地區查詢。立即需要消防、救護或救難請撥 119，需要警察請撥 110。',
    query:'搜尋國家或地區', example:'例如：印度、日本、US', country:'國家或地區', choose:'請選擇國家或地區',
    noMatch:'找不到相符項目。請試試其他拼法或兩碼地區代碼。',
    loading:'正在載入已儲存名錄…', failed:'無法載入已儲存名錄。', retry:'重試',
    directory:'臺灣外交部駐臺機構名錄', checked:'名錄查核日期', offices:'臺灣外交部列出的駐臺機構',
    purpose:'名錄包含貿易及文化機構。請向該機構確認可提供的領事服務。',
    noOffice:'此版臺灣外交部名錄未列出該地區的駐臺機構。請洽護照簽發機關的領事服務，確認負責台灣地區的辦事處。',
    line:'辦公室電話', official:'機構網站', hotline:'領事急難協助', verified:'官方急難電話來源',
    noHotline:'尚未核實此項目的領事急難專線。請洽駐臺機構或護照簽發機關查詢值班人員。',
    source:'資料由中華民國外交部提供，依政府資料開放授權條款第 1 版使用。',
    license:'資料授權條款', hotline1990:'1990 · 外來人士在臺生活諮詢', hotlineSource:'內政部移民署', taiwan:'在台灣如需緊急協助，請依情況聯絡當地緊急服務。',
  },
};

// Directory ranges keep their original display. The dialer opens the first published line.
export function dialHref(phone) {
  const first = phone.split(/[/~～]/u)[0].replace(/[ -]/g, '');
  return /^\+?\d{7,16}$/.test(first) ? 'tel:' + first : null;
}
function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (className) item.className = className;
  return item;
}
function link(text, href) {
  const a = node('a', text);
  a.href = href;
  return a;
}
function telLine(label, number) {
  const row = node('p', label + ' · ');
  const href = dialHref(number);
  row.append(href ? link(number, href) : document.createTextNode(number));
  return row;
}

export function mountMissions(element, lang = 'en') {
  const t = messages[lang] || messages.en;
  const index = makeRegionIndex(lang);
  const abort = new AbortController();
  let directory;
  const card = node('section',null,'card stack');
  const query = node('input',null,'field');
  query.type = 'search';
  query.placeholder = t.example;
  const searchLabel = node('label',t.query,'stack');
  searchLabel.append(query);
  const select = node('select',null,'field');
  const selectLabel = node('label',t.country,'stack');
  selectLabel.append(select);
  const status = node('p',t.loading,'hint');
  status.setAttribute('role','status');
  const result = node('div',null,'stack');
  const footer = node('p',null,'hint');
  footer.append(link(t.directory,mofa));
  card.append(node('h2',t.search,'section-title'),node('p',t.intro),searchLabel,selectLabel,status,result,footer);
  element.replaceChildren(card);

  function showEntry() {
    result.replaceChildren();
    const code = select.value;
    if (!directory || !code) return;
    const contacts = directory.emergency[code] || [];
    const offices = directory.offices.filter(o => o.region === code);
    result.append(node('h3',index.find(row => row.code === code).label));
    if (code === 'TW') {
      result.append(node('p',t.taiwan),link('119','tel:119'),link('110','tel:110'));
      return;
    }
    result.append(node('h4',t.hotline));
    if (!contacts.length) result.append(node('p',t.noHotline,'hint'));
    for (const contact of contacts) {
      const contactBlock = node('div',null,'stack');
      contactBlock.append(telLine(contact[lang],contact.phone),link(t.verified,contact.source));
      result.append(contactBlock);
    }
    result.append(node('h4',t.offices));
    if (!offices.length) result.append(node('p',t.noOffice),link(t.hotline1990,'tel:1990'),link(t.hotlineSource,nia));
    else result.append(node('p',t.purpose,'hint'));
    for (const office of offices) {
      const entry = node('article',null,'stack');
      entry.append(node('strong',office[lang]),telLine(t.line,office.phone),node('p',lang === 'zh' ? office.addressZh : office.addressEn,'hint'));
      if (office.url) entry.append(link(t.official,office.url));
      result.append(entry);
    }
  }
  function filter() {
    const rows = findRegions(index,query.value);
    const previous = select.value;
    select.replaceChildren(new Option(t.choose,''));
    for (const row of rows) select.append(new Option(row.label,row.code));
    const term = fold(query.value);
    const exact = term && rows.find(row => row.keys.includes(term));
    if (exact) select.value = exact.code;
    else if (rows.length === 1) select.value = rows[0].code;
    else if (previous && rows.some(row => row.code === previous)) select.value = previous;
    status.textContent = !rows.length ? t.noMatch : t.checked + ' · ' + directory.checked;
    showEntry();
  }
  async function load() {
    query.disabled = true;
    select.disabled = true;
    status.textContent = t.loading;
    try {
      const response = await fetch(new URL('./assets/missions.json',import.meta.url),{signal:abort.signal});
      if (!response.ok) throw Error('Unavailable directory');
      directory = await response.json();
      if (abort.signal.aborted) return;
      footer.replaceChildren(document.createTextNode(t.source + ' '),link(t.directory,directory.catalog),document.createTextNode(' · '),link(t.license,directory.license));
      query.disabled = select.disabled = false;
      filter();
    } catch {
      if (abort.signal.aborted) return;
      status.textContent = t.failed + ' ';
      const retry = node('button',t.retry,'btn');
      retry.type = 'button';
      retry.onclick = load;
      status.append(retry);
    }
  }
  query.addEventListener('input',filter);
  select.addEventListener('change',showEntry);
  load();
  return () => abort.abort();
}
