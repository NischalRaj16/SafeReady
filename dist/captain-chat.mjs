// "Ask Captain Cat": understands travel requests such as "I want to go to the beach" and recommends places
// from the official attraction list. The rule layer always works offline; an optional AI layer (Ollama or
// CGU through /api/assist) only rewrites the answer and may only talk about the places found here.
import { classify } from './engine.mjs';
import { enter } from './motion.mjs';
import { distanceKm } from './geo.mjs';

const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
const toZh = s => String(s || '').replace(/台/g, '臺');

// Each topic: words people type (English, Vietnamese with or without accents, Chinese) and words in official names.
// Name words carry a weight: 2 = clearly this kind of place, 1 = related.
export const TOPICS = {
  beach: { icon: '🏖️', say: ['beach', 'beaches', 'seaside', 'ocean', 'sea', 'swim', 'swimming', 'surf', 'bai bien', 'di bien', 'tam bien', 'bien', 'biển', '海', '海灘', '沙灘', '海邊', '海水浴場'],
    names: { '海水浴場': 2, '海灘': 2, '沙灘': 2, '海岸': 1, '海濱': 1, '灣': 1, '海邊': 1 } },
  hiking: { icon: '🥾', say: ['hike', 'hiking', 'trail', 'trails', 'trek', 'mountain', 'mountains', 'climb', 'leo nui', 'nui', 'núi', 'di bo duong dai', 'duong mon', 'đường mòn', 'di bo duong mon', 'trekking', '登山', '步道', '爬山', '健行', '山'],
    names: { '步道': 2, '古道': 2, '登山': 2, '山': 1 } },
  nightmarket: { icon: '🏮', say: ['night market', 'night markets', 'cho dem', 'chợ đêm', '夜市'],
    names: { '夜市': 2 } },
  // Restaurants come from a separate official list (see recommendFood); "names" stays empty so places never match it.
  food: { icon: '🍜', say: ['eat', 'eating', 'food', 'foods', 'hungry', 'restaurant', 'restaurants', 'dinner', 'lunch', 'meal', 'local food', 'michelin', 'bib gourmand',
    'an gi', 'do an', 'mon an', 'mon ngon', 'quan an', 'nha hang', 'đồ ăn', 'món ăn', 'ăn gì', 'quán ăn', 'nhà hàng', 'ăn tối', 'ăn trưa',
    '餐廳', '美食', '好吃', '吃什麼', '吃飯', '米其林'], names: {} },
  museum: { icon: '🏛️', say: ['museum', 'museums', 'gallery', 'exhibition', 'history', 'bao tang', 'trien lam', 'bảo tàng', '博物館', '美術館', '展覽'],
    names: { '博物館': 2, '美術館': 2, '紀念館': 1, '文化館': 1, '展示館': 1, '藝術館': 2, '科學館': 2 } },
  hotspring: { icon: '♨️', say: ['hot spring', 'hot springs', 'onsen', 'spa', 'suoi nuoc nong', 'suối nước nóng', '溫泉', '泡湯'],
    names: { '溫泉': 2, '湯': 1 } },
  temple: { icon: '⛩️', say: ['temple', 'temples', 'shrine', 'chùa', 'đền', 'miếu', 'ngoi chua', '寺', '廟', '宮廟'],
    names: { '寺': 2, '廟': 2, '宮': 1, '祠': 1 } },
  oldstreet: { icon: '🏘️', say: ['old street', 'old streets', 'old town', 'historic street', 'pho co', 'phố cổ', '老街'],
    names: { '老街': 2 } },
  waterfall: { icon: '💦', say: ['waterfall', 'waterfalls', 'thac nuoc', 'thác', '瀑布'], names: { '瀑布': 2 } },
  lake: { icon: '🛶', say: ['lake', 'lakes', 'reservoir', 'ho nuoc', 'hồ', '湖', '潭', '水庫'], names: { '湖': 2, '潭': 2, '水庫': 1 } },
  nature: { icon: '🌳', say: ['park', 'parks', 'nature', 'forest', 'green', 'cong vien', 'rung', 'thien nhien', 'công viên', 'rừng', '公園', '森林', '自然'],
    names: { '森林': 2, '公園': 1, '生態': 2, '自然': 1, '濕地': 2 } },
  farm: { icon: '🐄', say: ['farm', 'farms', 'ranch', 'nong trai', 'nông trại', '農場', '牧場'], names: { '農場': 2, '牧場': 2, '休閒農業': 2 } },
  kids: { icon: '🎠', say: ['kids', 'children', 'child', 'family', 'theme park', 'amusement', 'tre em', 'con nho', 'gia dinh', 'trẻ em', '親子', '樂園', '小孩'],
    names: { '樂園': 2, '遊樂': 2, '親子': 2, '共融': 1, '兒童': 2 } },
  art: { icon: '🎨', say: ['art', 'creative', 'design district', 'culture', 'nghe thuat', 'nghệ thuật', '文創', '藝術', '藝文'], names: { '文創': 2, '藝術': 2, '藝文': 2 } },
  cycling: { icon: '🚲', say: ['cycling', 'bike', 'bicycle', 'xe dap', 'xe đạp', '自行車', '單車'], names: { '自行車道': 2, '單車': 2 } },
  indoor: { icon: '☔', say: ['indoor', 'indoors', 'rain', 'rainy', 'trong nha', 'troi mua', 'trong nhà', 'trời mưa', '室內', '下雨', '雨天'], names: {} }
};

// Kinds of food: words people type, official CuisineClasses codes, and words in restaurant names.
// The codes have no published labels in the data; each was read from the restaurants that carry it, so names are used too.
export const FOOD = {
  vegetarian: { say: ['vegetarian', 'vegan', 'vegeterian', 'vegatarian', 'veggie', 'an chay', 'do chay', 'mon chay', 'quan chay', 'ăn chay', 'đồ chay', 'món chay', 'quán chay', '素食', '蔬食'], codes: [201], names: ['素食', '蔬食', '素'] },
  seafood: { say: ['seafood', 'seefood', 'sea food', 'fish', 'hai san', 'hải sản', '海鮮'], codes: [107], names: ['海鮮', '活魚', '活蝦', '漁'] },
  hotpot: { say: ['hot pot', 'hotpot', 'lẩu', '火鍋', '鍋物'], codes: [106], names: ['火鍋', '鍋物', '麻辣鍋'] },
  beefnoodle: { say: ['beef noodle', 'beef noodles', 'beef noodel', 'beef noodels', 'mi bo', 'mì bò', '牛肉麵'], codes: [113], names: ['牛肉麵'] },
  noodles: { say: ['noodle', 'noodles', 'noodel', 'noodels', 'ăn mì', 'tô mì', 'bún', '麵'], codes: [113], names: ['麵'] },
  dumplings: { say: ['dumpling', 'dumplings', 'dumplin', 'dumplins', 'xiaolongbao', 'xiao long bao', 'soup dumplings', 'há cảo', 'sủi cảo', 'bánh bao', '小籠包', '餃子', '湯包'], codes: [], names: ['餃', '湯包', '小籠'] },
  cafe: { say: ['coffee', 'coffe', 'coffeeshop', 'cafe', 'café', 'ca phe', 'cà phê', '咖啡'], codes: [103], names: ['咖啡', 'café', 'cafe', 'coffee'] },
  dessert: { say: ['dessert', 'desserts', 'deserts', 'sweet', 'sweets', 'shaved ice', 'bubble tea', 'tráng miệng', 'chè', 'đồ ngọt', 'trà sữa', '甜點', '豆花', '剉冰', '珍奶'], codes: [101], names: ['豆花', '冰', '甜', '芋圓'] },
  snacks: { say: ['street food', 'snack', 'snacks', 'an vat', 'ăn vặt', '小吃'], codes: [100], names: ['小吃', '肉圓', '滷肉飯', '蚵仔'] },
  japanese: { say: ['japanese', 'japenese', 'japnese', 'japanes', 'japanse', 'japanses', 'sushi', 'ramen', 'izakaya', 'udon', 'sashimi', 'tempura', 'món nhật', 'đồ nhật', '日式', '日本料理', '壽司', '拉麵'], codes: [4], names: ['日式', '壽司', '拉麵', '丼'] },
  korean: { say: ['korean', 'korena', 'koren', 'hàn quốc', 'món hàn', '韓式', '韓國'], codes: [5], names: ['韓'] },
  bbq: { say: ['bbq', 'barbecue', 'grill', 'nướng', '燒烤', '燒肉'], codes: [105], names: ['燒烤', '燒肉', '炭烤'] },
  breakfast: { say: ['breakfast', 'brunch', 'an sang', 'ăn sáng', '早餐', '早午餐', 'soy milk'], codes: [], names: ['早餐', '早午餐', '豆漿'] },
  hakka: { say: ['hakka', 'khách gia', '客家'], codes: [], names: ['客家'] },
  taiwanese: { say: ['taiwanese food', 'taiwanese', 'taiwanes', 'taiwanse', 'món đài loan', 'đồ ăn đài loan', '台菜', '臺菜'], codes: [], names: ['台菜', '臺菜', '古早味'] },
  chinese: { say: ['chinese food', 'chines', 'chinse', 'cantonese', 'sichuan', 'dim sum', 'món hoa', 'món quảng đông', 'tứ xuyên', '粵菜', '川菜', '港式', '中菜'], codes: [], names: ['粵菜', '川菜', '港式', '飲茶'] },
  southeast: { say: ['southeast asian', 'indonesian', 'indonesia', 'indonesion', 'thai', 'thailand', 'vietnamese', 'vietnames', 'vietnamse', 'malaysian', 'singaporean', 'burmese', 'filipino',
    'đông nam á', 'món thái', 'đồ thái', 'món việt', 'món indonesia', 'đồ indonesia', 'món malaysia', '東南亞', '泰式', '泰國菜', '越南', '印尼', '南洋', '馬來'],
    codes: [], names: ['泰式', '泰國', '泰味', '雲泰', '打拋', '越南', '南洋', '印尼', '馬來', '星馬', '緬甸'] },
  international: { say: ['western', 'french', 'italian', 'european', 'fine dining', 'steak', 'beefsteak', 'pasta', 'pizza', 'món âu', 'món tây', 'món pháp', 'món ý', 'bít tết', 'bò bít tết', '西餐', '法式', '義式', '牛排'], codes: [98, 108], names: ['義式', '法式', '西餐', '牛排'] }
};
// MICHELIN distinctions, best first. A city's MICHELIN places are shown near its centre (the list has no coordinates).
const AWARD_RANK = { '3star': 3, '2star': 2, '1star': 1, bib: 0 };
const MICHELIN_CITIES = { '臺北市': { lat: 25.04, lon: 121.53 }, '新北市': { lat: 25.01, lon: 121.47 }, '臺中市': { lat: 24.15, lon: 120.67 },
  '臺南市': { lat: 22.99, lon: 120.21 }, '高雄市': { lat: 22.63, lon: 120.30 }, '新竹市': { lat: 24.80, lon: 120.97 }, '新竹縣': { lat: 24.83, lon: 121.01 } };

// Counties and cities, with what people may type. Well-known areas far from their county centre carry their own point.
export const PLACES = [
  ['屏東縣', ['kenting', 'khen dinh', 'khẩn đinh', '墾丁'], { lat: 21.946, lon: 120.792 }],
  ['南投縣', ['sun moon lake', 'nhat nguyet dam', 'nhật nguyệt đàm', '日月潭'], { lat: 23.857, lon: 120.915 }],
  ['嘉義', ['alishan', 'a ly son', 'a lý sơn', '阿里山'], { lat: 23.511, lon: 120.802 }],
  ['新北市', ['new taipei', 'tan bac', 'tân bắc', '新北']], ['臺北市', ['taipei', 'dai bac', 'đài bắc', '臺北', '台北']],
  ['基隆市', ['keelung', 'co long', 'cơ long', '基隆']], ['桃園市', ['taoyuan', 'dao vien', 'đào viên', '桃園']],
  ['新竹', ['hsinchu', 'tan truc', 'tân trúc', '新竹']], ['苗栗縣', ['miaoli', 'mieu lat', '苗栗']],
  ['臺中市', ['taichung', 'dai trung', 'đài trung', '臺中', '台中']], ['彰化縣', ['changhua', 'chuong hoa', '彰化']],
  ['南投縣', ['nantou', '南投']], ['雲林縣', ['yunlin', 'van lam', '雲林']],
  ['嘉義', ['chiayi', 'gia nghia', '嘉義']], ['臺南市', ['tainan', 'dai nam', 'đài nam', '臺南', '台南']],
  ['高雄市', ['kaohsiung', 'cao hung', 'cao hùng', '高雄']], ['屏東縣', ['pingtung', 'binh dong', 'bình đông', '屏東']],
  ['宜蘭縣', ['yilan', 'nghi lan', '宜蘭']], ['花蓮縣', ['hualien', 'hoa lien', 'hoa liên', '花蓮']],
  ['臺東縣', ['taitung', 'dai dong', 'đài đông', '臺東', '台東']], ['澎湖縣', ['penghu', 'banh ho', 'bành hồ', '澎湖']],
  ['金門縣', ['kinmen', 'kim mon', '金門']], ['連江縣', ['matsu', 'ma to', '馬祖', '連江']]
];

// Vietnamese distress words (Raj's classifier covers English and Chinese). "cứu" alone would match "nghiên cứu".
// How each area is written in English and Vietnamese answers.
const AREA_NAMES = { '新北市': ['New Taipei', 'Tân Bắc'], '臺北市': ['Taipei', 'Đài Bắc'], '基隆市': ['Keelung', 'Cơ Long'], '桃園市': ['Taoyuan', 'Đào Viên'],
  '新竹': ['Hsinchu', 'Tân Trúc'], '苗栗縣': ['Miaoli', 'Miêu Lật'], '臺中市': ['Taichung', 'Đài Trung'], '彰化縣': ['Changhua', 'Chương Hóa'],
  '南投縣': ['Nantou', 'Nam Đầu'], '雲林縣': ['Yunlin', 'Vân Lâm'], '嘉義': ['Chiayi', 'Gia Nghĩa'], '臺南市': ['Tainan', 'Đài Nam'], '高雄市': ['Kaohsiung', 'Cao Hùng'],
  '屏東縣': ['Pingtung', 'Bình Đông'], '宜蘭縣': ['Yilan', 'Nghi Lan'], '花蓮縣': ['Hualien', 'Hoa Liên'], '臺東縣': ['Taitung', 'Đài Đông'],
  '澎湖縣': ['Penghu', 'Bành Hồ'], '金門縣': ['Kinmen', 'Kim Môn'], '連江縣': ['Matsu', 'Mã Tổ'] };
export const areaName = (zh, lang) => {
  if (lang === 'zh') return zh;
  const key = toZh(zh || '');
  return (AREA_NAMES[key] || AREA_NAMES[key.replace(/[市縣]$/, '')])?.[lang === 'vi' ? 1 : 0] || zh;
};
// What a result is called for a reader who cannot read Chinese: its official English name when a city publishes one,
// otherwise its type and city ("Beach · New Taipei"). The Chinese name stays underneath to show to locals.
export function displayName(result, topic, lang) {
  if (result.kind === 'pick') return { title: result.pick.name[lang === 'zh' ? 1 : 0], zh: lang === 'zh' ? '' : result.pick.name[1], translated: lang !== 'zh' };
  const [, zh, city, town, , , , , , , en, romanized] = result.row;
  if (lang === 'zh') return { title: zh, zh: '', area: city + town, translated: false };
  const label = chatText(lang).one[result.topic || topic];
  const type = result.topic ? `${TOPICS[result.topic].icon} ${label}` : guessType(zh, lang);
  return en ? { title: en, zh, area: areaName(city, lang), translated: true }
    : romanized ? { title: romanized, zh, area: `${type} · ${areaName(city, lang)}`, translated: true }
    :{ title: `${result.topic ? `${TOPICS[result.topic].icon} ${label}` : guessType(zh, lang)} · ${areaName(city, lang)}`, zh, area: '', translated: true };
}

const EXTRA_DANGER = ['cuu toi', 'cứu tôi', 'cứu với', 'cuu voi', 'cứu giúp', 'cap cuu', 'cấp cứu', 'bi thuong', 'bị thương', 'lac duong', 'lạc đường',
  'chay mau', 'chảy máu', 'tai nan', 'tai nạn', 'dong dat', 'động đất', 'chay nha', 'cháy nhà', 'hỏa hoạn', 'hoa hoan', 'đám cháy', 'dam chay', 'đuối nước', 'duoi nuoc'];

// A hazard named in the past ("there was an earthquake last year") or as a hypothetical
// ("what would I do if there were a fire") is not an emergency. Safety-first: any sign that
// it is happening now wins, so a message that mentions both is still treated as danger.
const PAST_MARKERS = /\b(last (year|week|month|night)|(year|month|week|day)s? ago|yesterday|back in \d{4}|in 20\d\d|used to|since the)\b|去年|上個月|上週|昨天|以前|之前|nam ngoai|tuan truoc|thang truoc|hom qua|truoc day/;
const HYPOTHETICAL_MARKERS = /\b(if (there|a|an|it|we|i|you)|what if|what would i|what should i do if|in case of|suppose|hypothetical\w*|practice for)\b|如果|假如|萬一|neu co|gia su/;
const PRESENT_MARKERS = /\b(right now|now|currently|happening|trapped|stuck|cannot get out|can ?'?t get out|help me|still (inside|shaking|burning|here))\b|現在|正在|受困|救命|bay gio|dang bi|mac ket|cuu toi/;
// Exported so the acceptance cases can assert on it directly.
export const happeningNow = text => {
  const f = fold(text);
  if (PRESENT_MARKERS.test(f)) return true;
  return !(PAST_MARKERS.test(f) || HYPOTHETICAL_MARKERS.test(f));
};

// Fear, or a plea for help, with no situation named - "I'm scared, please help". One short
// question settles whether this is an emergency before any coping advice is offered.
const UNCLEAR_URGENCY = /\b(scared|afraid|frightened|terrified|help me|please help|need help)\b|害怕|好怕|幫幫我|救救我|so qua|so lam|giup toi|giup minh/i;
// Only these count as answering it; anything longer is read as a new situation.
const URGENCY_ANSWER = /^(?:yes|yeah|yep|yup|i am|i think so|no|nope|not sure|是|對|有|不是|沒有|沒|co|khong|chua|roi)[.!?。！]?$/i;
const URGENCY_NO = /^(?:no|nope|不是|沒有|沒|khong)[.!?。！]?$/i;

// Personal-safety situations (being followed, harassed, threatened, robbed). These need the police (110), not places.
const PERSONAL_EN = /\b(follow(s|ed|ing)?\s+(me|us)|stalk\w*|harass\w*|grop\w*|touch(ed|ing)?\s+me|threat\w*|rob(bed|bery|bing)?|mugg\w*|(?<!panic\s+|anxiety\s+|heart\s+|asthma\s+)attack\w*|assault\w*|kidnap\w*|unsafe|not safe|being watched|watching me|(behind|chasing|chased)\s+(me|us)|creep\w*|scam(med)?)\b/;
const PERSONAL_VI = /(co (nguoi|ai|thang|ke|ga) (dang |cu )?(theo|bam theo|di theo|nhin)|(theo doi|bam theo|di theo|theo sau|rinh) (toi|minh|em|chung toi|tui)|quay roi|sam so|bi cuop|cuop giat|bi trom|de doa|bat coc|tan cong|danh toi|khong an toan|bi lua|so qua co nguoi)/;
const PERSONAL_ZH = /跟蹤|跟踪|有人跟著|有人跟着|跟著我|跟着我|尾隨|騷擾|骚扰|搶劫|抢劫|被搶|被偷|威脅|威胁|綁架|性騷|不安全|偷拍/;
export const personalSafety = text => PERSONAL_EN.test(String(text).toLowerCase()) || PERSONAL_VI.test(fold(text)) || PERSONAL_ZH.test(String(text));

// The field guide's classifier reads English and Chinese. For a Vietnamese message, add English words for what it says.
const VI_TO_EN = [['bi thuong', 'injured'], ['chay mau', 'bleeding'], ['tai nan', 'accident injured'], ['dong dat', 'earthquake'], ['chay nha', 'fire'], ['dam chay', 'fire'], ['bi chay', 'fire'],
  ['hoa hoan', 'fire'], ['lac duong', 'lost'], ['bi lac', 'lost'], ['duoi nuoc', 'drowning'], ['ngap', 'flood'], ['lu lut', 'flood'], ['lu quet', 'flood'], ['con bao', 'typhoon'], ['bao lon', 'typhoon'],
  ['sat lo', 'landslide'], ['song than', 'tsunami'], ['ngat', 'unconscious'], ['kho tho', 'cannot breathe'], ['dau nguc', 'chest pain'], ['mac ket', 'trapped'], ['gay chan', 'broken leg'], ['dau', 'pain'], ['bi om', 'sick'], ['bi benh', 'sick'], ['chong mat', 'dizzy'],
  ['buon non', 'nausea'], ['bi sot', 'fever'], ['sot cao', 'fever'], ['di ung', 'allergic reaction'], ['so qua', 'scared'], ['rat so', 'scared'], ['hoang', 'panic'], ['canh sat', 'police'],
  ['cong an', 'police'], ['ho chieu', 'lost passport'], ['mat vi', 'lost wallet'], ['giup', 'help'], ['cuu', 'help'], ['co khoi', 'smoke'], ['nhieu khoi', 'smoke'], ['lac', 'lost']];
export function guideInput(message) {
  const folded = fold(message) + ' ';
  const english = [...new Set(VI_TO_EN.filter(([vi]) => folded.includes(vi)).map(([, en]) => en))];
  return english.length ? `${message} (${english.join(', ')})` : message;
}
// Hands a dangerous message over to the "I need help" page, which reads it and shows the safety steps.
let pendingHandoff;
export function handOff(kind, message) {
  pendingHandoff = { kind, text: String(message).slice(0, 500), input: guideInput(message).slice(0, 2000), at: Date.now() };
  try { sessionStorage.setItem('sr-handoff', JSON.stringify(pendingHandoff)); } catch {}
}
export function takeHandoff(now = Date.now()) {
  let data = pendingHandoff;
  pendingHandoff = null;
  try {
    const raw = sessionStorage.getItem('sr-handoff');
    sessionStorage.removeItem('sr-handoff');
    data ||= raw && JSON.parse(raw);
  } catch {}
  return data && ['personal', 'danger'].includes(data.kind) && now - data.at < 60000 ? data : null;
}

// "I feel good" assumes the person is fine. Anything that says otherwise goes to "I need help".
// Problem words switch even inside a travel request ("I'm lost on the trail"); a bare call for help switches
// only when the message asks for nothing else ("help me find a night market" stays here).
const DISTRESS = ['lost', 'got lost', 'hurt', 'injured', 'injury', 'pain', 'sick', 'ill', 'dizzy', 'faint', 'fainted', 'vomit', 'vomiting', 'fever',
  'scared', 'afraid', 'frightened', 'emergency', 'accident', 'ambulance', 'police', 'fire', 'smoke', 'flood', 'trapped', 'stuck',
  'cannot breathe', "can't breathe", 'chest pain', 'allergic', 'lost my passport', 'lost my wallet', 'lost my phone', 'missing',
  'bị lạc', 'lạc rồi', 'lạc đường', 'bị đau', 'đau quá', 'đau bụng', 'đau đầu', 'đau ngực', 'bị ốm', 'ốm rồi', 'bị bệnh', 'chóng mặt', 'buồn nôn',
  'bị sốt', 'sốt cao', 'ngất', 'khó thở', 'dị ứng', 'sợ quá', 'rất sợ', 'đang sợ', 'hoảng', 'khẩn cấp', 'cấp cứu', 'tai nạn', 'cảnh sát', 'công an', 'xe cứu thương',
  'cháy', 'có khói', 'nhiều khói', 'lũ', 'ngập', 'mắc kẹt', 'bị kẹt', 'mất hộ chiếu', 'mất ví', 'mất điện thoại', 'bị mất', 'mất tích',
  '迷路', '走失', '受傷', '好痛', '很痛', '生病', '不舒服', '頭暈', '發燒', '昏倒', '呼吸困難', '過敏', '害怕', '好可怕', '緊急', '車禍', '意外',
  '救護車', '報警', '警察', '火災', '失火', '冒煙', '淹水', '受困', '護照不見', '護照掉了', '錢包不見', '手機不見', '失蹤'];
const HELP = ['help', 'help me', 'i need help', 'please help', 'sos', 'giúp tôi', 'giúp với', 'giúp mình', 'cứu', 'làm ơn giúp', '救命', '幫幫我', '幫我', '救我'];
export const distress = (text, hasRequest) => DISTRESS.some(w => says(text, w)) || (!hasRequest && HELP.some(w => says(text, w)));

// Mental health / emotional state detection (panic, anxiety, anger, stress, sadness/depression, crisis).
const MOOD_PATTERNS = [
  ['crisis', /\b(suicid\w*|kill myself|want to die|wanna die|end my life|end it all|hurt myself|self[- ]?harm|cut myself|no reason to live)\b/],
  ['panic', /\b(panic(king|ked)?|panic attack|heart racing|freaking out|can'?t calm down|hyperventilat\w*|losing control)\b/],
  ['anxiety', /\b(feel scared|i(?:'m| am) scared|anxious|anxiety|worried|worrying|nervous|on edge|restless|overthink(ing)?|dread(ing)?|uneasy)\b/],
  ['anger', /\b(angry|anger|mad|furious|frustrat(ed|ing)|irritat(ed|ing)|rage|pissed( off)?|annoyed|resentful)\b/],
  ['stress', /\b(stress(ed|ful)?|overwhelm(ed|ing)?|burn(ed|t)? out|burnout|too much pressure|can'?t cope|exhausted|drained)\b/],
  ['sadness', /\b(sad|depress(ed|ing|ion)?|worthless|feeling down|feel down|hopeless|lonely|alone|empty|crying|cry|heartbroken|miserable|unhappy|grief|grieving)\b/]
];
export function detectMood(text) {
  const s = String(text || '').toLowerCase();
  for (const [mood, re] of MOOD_PATTERNS) if (re.test(s)) return mood;
  const folded = fold(s);
  if (/想自殺|不想活|傷害自己|tu tu|muon chet|tu lam hai/.test(folded)) return 'crisis';
  if (/恐慌|驚恐|hoang loan|hoang so/.test(folded)) return 'panic';
  if (/焦慮|緊張|lo lang|bat an/.test(folded)) return 'anxiety';
  if (/難過|傷心|buon ba|co don/.test(folded)) return 'sadness';
  return null;
}

// Where a word first appears in the message, to keep "beach, then steak" in that order. -1 when absent.
function firstAt(text, words) {
  const folded = fold(text);
  return words.reduce((best, word) => {
    const m = new RegExp('(^|[^a-z])' + fold(word).replace(/ /g, '\\s+') + '($|[^a-z])').exec(folded);
    const at = m ? m.index + m[1].length : -1;
    return at >= 0 && (best < 0 || at < best) ? at : best;
  }, -1);
}
// Times of day the person asks for ("sáng đi bảo tàng, chiều ăn món Thái"). Matched on the original text, so "tôi" is not "tối".
const TIME_WORDS = {
  morning: ['morning', 'breakfast', 'buổi sáng', 'sáng nay', 'sáng mai', 'sáng', 'ăn sáng', '早上', '上午', '早晨', '早餐'],
  afternoon: ['afternoon', 'lunch', 'noon', 'buổi chiều', 'chiều nay', 'chiều', 'buổi trưa', 'trưa', '下午', '中午', '午餐'],
  evening: ['evening', 'tonight', 'dinner', 'at night', 'buổi tối', 'tối nay', 'tối', 'ban đêm', '晚上', '今晚', '晚餐', '傍晚']
};
const NOT_TIME = /sáng tạo|chiều cao|chợ đêm/g;  // "creative", "height", "night market"
function timeIn(clause) {
  const text = clause.replace(NOT_TIME, ' ');
  for (const [slot, words] of Object.entries(TIME_WORDS))
    if (words.some(w => /[一-鿿]/.test(w) ? text.includes(w) : new RegExp('(^|[^\\p{L}])' + w + '($|[^\\p{L}])', 'u').test(text))) return slot;
  return null;
}
// Splits the message into parts ("…, then …", "rồi", "然後") and gives each activity the time of day said in its part.
function timesFor(text, order, at) {
  const cuts = [0];
  for (const m of text.matchAll(/[,，、;；.。!?]|(?:^|\s)(?:then|and|after that|afterwards|rồi|và|sau đó)(?=\s|$)|然後|再/gu)) cuts.push(m.index + 1);
  cuts.push(text.length + 1);
  const times = {};
  for (const id of order) {
    const p = at(id), i = cuts.findIndex((c, k) => p >= c && p < cuts[k + 1]);
    const slot = i >= 0 ? timeIn(text.slice(cuts[i], cuts[i + 1])) : null;
    if (slot) times[id] = slot;
  }
  return times;
}
const PLAN_WORDS =/schedule|itinerary|\bplan\b|day trip|\bthen\b|after that|lịch trình|lên lịch|kế hoạch|rồi đi|sau đó|行程|安排|規劃|然後|再去/;

function says(text, word) {
  if (/[^\x00-\x7f]/.test(word)) return text.includes(word) || fold(text).includes(fold(word)) && !/^[a-z ]+$/.test(fold(word));
  return new RegExp('(^|[^a-z])' + word.replace(/ /g, '\\s+') + '($|[^a-z])').test(fold(text));
}

function isNegated(text, word) {
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (/[^\x00-\x7f]/.test(word)) {
    if (new RegExp('(?:不要吃|不想吃|不能吃|不要|不吃|別吃|別|除了|避開)\\s*' + escRe(word)).test(text)) return true;
    const fWord = fold(word);
    if (!/^[a-z ]+$/.test(fWord)) {
      return new RegExp('(?:^|[,.;!?]\\s*|\\s)(?:khong|tranh|dung|ngoai tru|bo)\\s+(?:an\\s+|mon\\s+|do\\s+)?(?:[a-z]+\\s+(?:or|and|va|hay)\\s+)?' + escRe(fWord).replace(/ /g, '\\s+') + '($|[^a-z])').test(fold(text));
    }
    return false;
  }
  const wPat = escRe(word).replace(/ /g, '\\s+');
  return new RegExp('(?:^|[,.;!?]\\s*|\\s)(?:not|no|without|except|excluding|exclude|avoid|skip|non[- ]?|don\'?t\\s+(?:want|like|eat)|do\\s+not\\s+(?:want|like|eat)|rather\\s+not|anything\\s+but|khong|tranh|dung|ngoai tru|bo)\\s+(?:any\\s+|eating\\s+|eat\\s+|the\\s+|an\\s+|mon\\s+|do\\s+)?(?:[a-z]+\\s+(?:or|and|va|hay)\\s+)?' + wPat + '($|[^a-z])').test(fold(text));
}

const TRANSIT_RE = /\b(how\s+(?:to|do\s+i|can\s+i)\s+(?:travel|get|go|reach)|how long (?:does|will) it take to (?:get|go|travel)|directions?\s+(?:to|from)|route\s+(?:to|from)|which\s+(?:mrt|bus|train|line)|take\s+(?:the\s+)?(?:mrt|bus|train))\b|\bfrom\s+.{2,60}\s+to\s+.{2,60}|怎麼去|如何前往|搭什麼車|捷運怎麼搭|đi như thế nào|chỉ đường/i;
function parseTransit(message) {
  const raw = String(message || '').trim().slice(0, 500);
  if (!TRANSIT_RE.test(raw)) return null;
  let origin = '', destination = '';
  const fromTo = raw.match(/\bfrom\s+([^?.!,;]+?)\s+to\s+([^?.!,;]+)/i);
  if (fromTo) {
    origin = fromTo[1].trim();
    destination = fromTo[2].trim();
  } else {
    const toMatch = raw.match(/(?:travel|get|go|reach|directions?|route|mrt|bus|train|line|walk|drive)\s+(?:to|for)\s+([^?.!,;]+?)(?:\s+from\s+([^?.!,;]+))?(?:[?.!,;]|$)/i);
    if (toMatch) {
      destination = toMatch[1].trim();
      if (toMatch[2]) origin = toMatch[2].trim();
    }
    if (!origin) {
      const fromAfter = raw.match(/(?:^|[?.!,;\s])from\s+([^?.!,;]+?)(?:[?.!,;]|$)/i);
      if (fromAfter) origin = fromAfter[1].trim();
    }
  }
  if (!destination) destination = raw.match(/(?:怎麼去|如何前往|chỉ đường đến|đến)\s*([^?？!！,，]+)/i)?.[1].trim() || '';
  const modeSuffix = /\s+by (?:mrt|metro|train|bus|car|bike|bicycle|public transit|public transport)\s*$/i;
  return { origin: origin.replace(modeSuffix, ''), destination: destination.replace(modeSuffix, '') };
}

// Reads a message into topics, a place, and preferences. Pure and testable.
export function understand(message) {
  const text = String(message || '').normalize('NFC').toLowerCase().slice(0, 500);
  const topics = Object.keys(TOPICS).filter(id => TOPICS[id].say.some(word => says(text, word)));
  const excludedFoodKinds = Object.keys(FOOD).filter(id => FOOD[id].say.some(word => isNegated(text, word)));
  const foodKinds = Object.keys(FOOD).filter(id => !excludedFoodKinds.includes(id) && FOOD[id].say.some(word => says(text, word)));
  if (foodKinds.includes('beefnoodle')) foodKinds.splice(foodKinds.indexOf('noodles'), foodKinds.includes('noodles') ? 1 : 0);
  // A kind of food Captain Cat has no list for ("Mexican food", "món Ấn Độ"): say so instead of quietly ignoring it.
  const NOT_A_CUISINE = /^(good|local|street|fast|sea|star|starred|michelin|the|some|nice|cheap|any|healthy|best|famous|delicious|tasty|great|hot|spicy|real|traditional|authentic|night|more|other|your|my|for|eat|not|no|without|except|avoid|ăn|ngon|gì|nào|rẻ|nhẹ|đường phố|địa phương|đặc sản)$/;
  let unknownFood = null;
  if (!foodKinds.length && !excludedFoodKinds.length) {
    const m = text.match(/\b([a-z]+)\s+(?:food|cuisine|dishes|restaurants?)\b/) || text.match(/(?:món|đồ ăn|quán)\s+([a-zà-ỹ]+(?:\s+độ)?)/);
    if (m && !NOT_A_CUISINE.test(m[1])) unknownFood = m[1];
  }
  if ((foodKinds.length || unknownFood || excludedFoodKinds.length) && !topics.includes('food')) topics.push('food');
  const michelin = /michelin|bib gourmand|米其林|必比登/.test(text);
  const starred = /\bstars?\b|starred|fine dining|sang trọng|cao cấp|sao michelin|nhà hàng sao|星級|摘星|一星|二星|三星/.test(text);
  // "sea" inside "sea waves" is still a beach; but "山" alone inside a place name like 陽明山 should not add hiking twice.
  let place = null, center = null;
  for (const [city, words, point] of PLACES) if (words.some(w => says(text, w))) { place = city; center = point || null; break; }
  const safety = classify(guideInput(text), 'en');
  const rawDanger = EXTRA_DANGER.some(w => says(text, w)) || distress(text, topics.length > 0)
    || safety.hazards.length > 0 || safety.needs.includes('rescue') || safety.needs.includes('immediate_safety');
  // Past and hypothetical hazards drop out of the emergency path, so someone describing
  // what they lived through gets support instead of "call 119". Crisis is never de-escalated.
  const danger = rawDanger && (detectMood(text) === 'crisis' || happeningNow(text));
  const personal = personalSafety(message);
  const mood = personal ? null : detectMood(text);
  const foldedText = fold(text);
  const hasIndoorWord = /\b(indoor|indoors|inside|place|places|spot|spots|activity|activities)\b|trong nha|室內/.test(foldedText);
  const hasOtherTopic = topics.some(t => t !== 'indoor');
  const weather = !personal && !danger && !hasIndoorWord && !hasOtherTopic && !PLAN_WORDS.test(text) &&
    /\b(weather|forecast|temperature|temp|humidity|rain|raining|rainy|umbrella|sunny|cloudy|windy)\b|thoi tiet|nhiet do|du bao|troi mua|天氣|氣溫|溫度|預報|下雨|會下雨/.test(foldedText);
  const weatherDay = /\b(day after tomorrow)\b|ngay kia|後天/.test(foldedText) ? 2
    : /\btomorrow\b|ngay mai|明天/.test(foldedText) ? 1 : 0;
  const transit = !personal && !danger && !weather ? parseTransit(message) : null;
  if (weather || transit) { topics.splice(0, topics.length); if (transit) foodKinds.splice(0, foodKinds.length); }
  const outsideList = /\b(outside\s+(the\s+)?list|beyond\s+(the\s+)?list|off\s+(the\s+)?list|not\s+(in|on)\s+(the\s+)?list|other\s+than\s+(the\s+)?list|more\s+options|other\s+places|other\s+restaurants|anything\s+else)\b|ngoai\s+danh\s+sach|清單外|清單以外|名單外|名單以外|其他推薦/.test(foldedText);
  // Activities in the order they were asked for; food counts once, wherever its first food word is.
  const at = id => Math.min(...(id === 'food' ? [TOPICS.food.say, ...foodKinds.map(k => FOOD[k].say)] : [TOPICS[id].say]).map(w => firstAt(text, w)).filter(x => x >= 0));
  const order = topics.filter(id => id !== 'indoor').sort((a, b) => at(a) - at(b));
  const times = timesFor(text, order, at);
  const plan = !personal && !transit && (order.length > 1 || PLAN_WORDS.test(text)) && order.length > 0;
  return { plan, times: personal ? {} : times, unknownFood: personal || transit ? null : unknownFood, order: personal ? [] : order, topics: personal ? [] : topics, foodKinds: personal ? [] : foodKinds, excludedFoodKinds: personal || transit ? [] : excludedFoodKinds, weather, weatherDay, transit, outsideList: !personal && outsideList, michelin: (michelin || starred) && !personal, starred: starred && !personal, place, center, danger: danger && !personal && (safety.urgency === 'immediate' || !mood), personal, mood,
    // How many concrete hazards the reviewed rules actually identified. Zero plus fear
    // wording is the "unclear urgency" case: ask one question rather than assume either way.
    hazards: safety.hazards.length, near: /\b(near|nearby|close|closest)\b|gần|gan day|附近|最近/.test(text), free: /\bfree\b|miễn phí|mien phi|免費/.test(text) };
}

// The kind of place a Chinese name describes, in the reader's language ("🏖️ Beach"), or a plain "📍 Attraction".
// Common kinds of place that are not chat topics, by a word in the Chinese name: [words, icon, English, Vietnamese].
const GENERIC = [
  [['遊客中心', '服務中心'], 'ℹ️', 'Visitor centre', 'Trung tâm du khách'], [['觀光工廠'], '🏭', 'Factory tour', 'Nhà máy tham quan'],
  [['文創', '文化園區', '園區'], '🎨', 'Cultural park', 'Khu văn hóa sáng tạo'], [['紀念碑'], '🗿', 'Monument', 'Đài tưởng niệm'],
  [['紀念館', '故事館', '文物館', '文化館', '展示館', '會館'], '🏛️', 'Heritage hall', 'Nhà văn hóa / tưởng niệm'],
  [['商圈', '購物', '商場', '百貨', '店家', '商店'], '🛍️', 'Shopping area', 'Khu mua sắm'], [['市場'], '🛒', 'Market', 'Chợ'],
  [['廣場'], '🏙️', 'Plaza', 'Quảng trường'], [['車站', '捷運'], '🚉', 'Station', 'Nhà ga'], [['漁港', '碼頭', '港'], '⚓', 'Harbour / pier', 'Cảng / bến tàu'],
  [['吊橋', '大橋', '橋'], '🌉', 'Bridge', 'Cây cầu'], [['部落'], '🏘️', 'Indigenous village', 'Làng thổ dân'], [['聚落', '古厝', '眷村', '故居'], '🏚️', 'Historic village / house', 'Làng cổ / nhà cổ'],
  [['遊憩區', '風景區', '遊樂區', '休閒區'], '🏞️', 'Scenic area', 'Khu thắng cảnh'], [['隧道'], '🚇', 'Tunnel', 'Đường hầm'],
  [['球場', '體育館', '巨蛋'], '🏟️', 'Stadium', 'Sân vận động'], [['劇院', '劇場', '音樂廳'], '🎭', 'Theatre', 'Nhà hát'],
  [['政府', '議會', '總統府'], '🏢', 'Government landmark', 'Tòa nhà chính quyền'], [['大樓', '101'], '🏙️', 'Landmark building', 'Tòa nhà biểu tượng'],
  [['大學', '學校'], '🎓', 'Campus', 'Khuôn viên trường'], [['動物園'], '🦁', 'Zoo', 'Sở thú'], [['中心'], '🏢', 'Centre', 'Trung tâm']];
export function guessType(name, lang) {
  const best = Object.keys(TOPICS).filter(t => t !== 'indoor' && t !== 'kids').map(t => [t, scoreName(name, t)]).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1]) return `${TOPICS[best[0]].icon} ${chatText(lang).one[best[0]]}`;
  const generic = lang !== 'zh' && GENERIC.find(([words]) => words.some(w => name.includes(w)));
  return generic ? `${generic[1]} ${generic[lang === 'vi' ? 3 : 2]}` : `📍 ${chatText(lang).place}`;
}
function scoreName(name, topic) {
  const clean = toZh(name).replace(/臺灣|排灣/g, '');  // 灣 (bay) is also part of 臺灣 (Taiwan) and 排灣 (Paiwan people)
  // A fort, visitor centre or harbour named after a bay is not a beach.
  if (topic === 'beach' && /[砲炮][台臺]|遊客中心|服務中心|漁港|碼頭|車站|文化|歷史|園區|館/.test(clean)) return 0;
  // A mosque (清真寺) or church is not a temple; 宮 alone is often a palace, hall or shop.
  if (topic === 'temple' && /清真|教堂|禮拜堂|宮殿|皇宮/.test(clean)) return 0;
  return Object.entries(TOPICS[topic].names).reduce((best, [word, weight]) => clean.includes(word) ? Math.max(best, weight) : best, 0);
}

// Finds the best official places (and Captain Cat picks) for the request around a starting point.
export function recommend({ rows, picks = [], request, from, limit = 5 }) {
  const topics = request.topics.filter(t => t !== 'indoor');
  const indoorOnly = request.topics.includes('indoor');
  const inPlace = row => !request.place || toZh(row[2]).includes(request.place);
  let start = from;
  if (request.center) start = request.center;
  else if (request.place) {
    const local = rows.filter(inPlace);
    if (local.length) start = { lat: local.reduce((a, r) => a + r[4], 0) / local.length, lon: local.reduce((a, r) => a + r[5], 0) / local.length };
  }
  const pickIds = new Set(picks.map(p => p.official).filter(Boolean).map(id => id.replace('Attraction_', '')));
  const found = [];
  for (const row of rows) {
    if (!inPlace(row) || pickIds.has(row[0])) continue;
    if (indoorOnly && row[6] !== 'indoor') continue;
    const best = topics.length ? topics.reduce((a, t) => scoreName(row[1], t) > scoreName(row[1], a) ? t : a) : 'indoor';
    const match = topics.length ? scoreName(row[1], best) : (indoorOnly ? 1 : 0);
    if (!match) continue;
    const km = distanceKm(start.lat, start.lon, row[4], row[5]);
    if (request.center && km > 35) continue;  // a named area such as Kenting means places in that area
    found.push({ kind: 'official', row, name: row[1], topic: best, km, score: match * 15 - km });
  }
  for (const pick of picks) {
    if (pick.verified && pick.verified.status !== 1) continue;
    const zh = pick.name[1];
    const match = topics.length ? Math.max(...topics.map(t => scoreName(zh, t))) : (indoorOnly && pick.kind === 'indoor' ? 1 : 0);
    if (!match || (indoorOnly && pick.kind !== 'indoor')) continue;
    if (request.place && !(pick.verified?.address || '').includes(request.place.replace('市', '').replace('縣', ''))) continue;
    const km = distanceKm(start.lat, start.lon, pick.lat, pick.lon);
    found.push({ kind: 'pick', pick, name: zh, km, score: match * 15 - km + 10 });
  }
  // One entry per spot: the official list often has a place and its visitor centre or surf base a few hundred metres apart.
  const kept = [];
  for (const item of found.sort((a, b) => b.score - a.score)) {
    const [lat, lon] = item.kind === 'pick' ? [item.pick.lat, item.pick.lon] : [item.row[4], item.row[5]];
    if (kept.some(k => k.at && distanceKm(lat, lon, k.at[0], k.at[1]) < 0.8)) continue;
    item.at = [lat, lon]; kept.push(item);
    if (kept.length === limit) break;
  }
  return kept;
}

const foodMatch = (kinds, row) => kinds.some(k => FOOD[k].codes.some(c => row[6].includes(c)) || FOOD[k].names.some(w => row[1].includes(w)));
// The kind of food a restaurant row serves, for its label.
export function foodKindOf(row) {
  return Object.keys(FOOD).find(k => FOOD[k].names.some(w => row[1].includes(w))) || Object.keys(FOOD).find(k => FOOD[k].codes.some(c => row[6].includes(c))) || null;
}
// Places to eat: Captain Cat's MICHELIN picks first (Taipei and New Taipei only), then official restaurants by distance.
export function recommendFood({ restaurants = [], michelin = [], request, from, limit = 5 }) {
  const kinds = request.foodKinds || [];
  const excluded = request.excludedFoodKinds || [];
  // Directory categories do not establish whether a menu meets an ingredient exclusion.
  if (request.unknownFood || excluded.includes('seafood')) return [];
  let start = request.center || from;
  if (request.place && !request.center) {  // distances from the middle of the named city, not from where the user is
    const inCity = restaurants.filter(r => toZh(r[2]).includes(request.place));
    if (inCity.length) start = { lat: inCity.reduce((a, r) => a + r[4], 0) / inCity.length, lon: inCity.reduce((a, r) => a + r[5], 0) / inCity.length };
    else if (MICHELIN_CITIES[request.place]) start = MICHELIN_CITIES[request.place];
  }
  // MICHELIN places in the named city (新竹 covers the city and the county), or in cities whose centre is within 30 km.
  const cities = request.place ? Object.keys(MICHELIN_CITIES).filter(c => c.startsWith(request.place.replace(/[市縣]$/, '')))
    : Object.keys(MICHELIN_CITIES).filter(c => distanceKm(start.lat, start.lon, MICHELIN_CITIES[c].lat, MICHELIN_CITIES[c].lon) < 30);
  // Everyday meals: Bib Gourmand (good value). Stars only when asked for, best first.
  const stars = michelin.filter(m => cities.includes(m.city) && (!kinds.length || kinds.some(k => m.food.includes(k))) &&
      (!excluded.length || !excluded.some(k => m.food.includes(k))) &&
      (request.starred ? m.award !== 'bib' : m.award === 'bib'))
    .sort((a, b) => AWARD_RANK[b.award] - AWARD_RANK[a.award]);
  const chosen = stars.slice(0, request.michelin ? limit : 3).map(pick => ({ kind: 'michelin', pick }));
  if (request.michelin) return chosen;
  const local = [];
  for (const row of restaurants) {
    if (request.place && !toZh(row[2]).includes(request.place)) continue;
    if (/公司|商行|工廠|工作室|農會|食品|加工|批發|超市|mart/i.test(row[1])) continue;  // businesses and shops, not places to eat
    if (excluded.length && foodMatch(excluded, row)) continue;
    if (kinds.length ? !foodMatch(kinds, row) : row[6].length && row[6].every(c => c === 115 || c === 116)) continue;  // 115/116: local products and gift shops
    const km = distanceKm(start.lat, start.lon, row[4], row[5]);
    if (!request.place && km > 30) continue;
    local.push({ kind: 'restaurant', row, name: row[1], km });
  }
  local.sort((a, b) => a.km - b.km);
  const more = local.length < limit - chosen.length ? stars.slice(chosen.length, limit - local.length).map(pick => ({ kind: 'michelin', pick })) : [];
  return [...chosen, ...more, ...local.slice(0, limit - chosen.length - more.length)];
}

// A day plan from a request with several activities ("beach, then steak"): one place per activity, in the order asked,
// each one near the stop before it. A night market always goes last, in the evening.
const SLOTS = { 1: ['afternoon'], 2: ['afternoon', 'evening'], 3: ['morning', 'afternoon', 'evening'] };
const keyOf = r => r.pick?.url || (Array.isArray(r.pick?.name) ? r.pick.name[1] : null) || r.row?.[0];
const whereIs = r => r.kind === 'pick' ? { lat: r.pick.lat, lon: r.pick.lon } : r.kind === 'michelin' ? null : { lat: r.row[4], lon: r.row[5] };
export function buildChatPlan({ rows = [], picks = [], restaurants = [], michelin = [], request, from }) {
  const times = request.times || {};
  const RANK = { morning: 0, afternoon: 1, evening: 2 };
  // The times asked for come first ("morning museum, afternoon Thai food"); a night market is in the evening;
  // the rest follow in the order asked. Stops are then visited in time order.
  // "Dinner at a night market": the night market is the meal, unless a kind of food was asked for.
  const meal = request.order.includes('nightmarket') && !request.foodKinds.length && !request.michelin;
  let order = request.order.filter(t => t !== 'nightmarket' && !(meal && t === 'food')).concat(request.order.includes('nightmarket') ? ['nightmarket'] : []).slice(0, 3);
  const asked = order.map(t => times[t] || (t === 'nightmarket' ? 'evening' : null));
  let slots;
  if (asked.some(Boolean)) {
    slots = [];
    for (const [i, slot] of asked.entries()) {
      if (slot) { slots.push(slot); continue; }
      const before = slots.length ? RANK[slots[slots.length - 1]] : order.length === 3 ? -1 : 0;
      const later = asked.slice(i + 1).find(Boolean);
      const free = Object.keys(RANK).find(s => RANK[s] > before && (!later || RANK[s] < RANK[later]) && !asked.includes(s) && !slots.includes(s));
      slots.push(free || Object.keys(RANK).find(s => RANK[s] >= Math.max(before, 0)) || 'evening');
    }
    const sorted = order.map((t, i) => [t, slots[i], i]).sort((a, b) => RANK[a[1]] - RANK[b[1]] || a[2] - b[2]);
    order = sorted.map(x => x[0]); slots = sorted.map(x => x[1]);
  } else slots = SLOTS[order.length] || [];
  const stops = [], used = new Set();
  let here = null;  // the last stop with a known position
  // A place to eat after another stop must be close to it: a restaurant within 10 km, or a MICHELIN place in that city.
  const near = list => list.find(r => r.kind === 'restaurant' && r.km <= 10) || list.find(r => r.kind === 'michelin');
  for (const [i, topic] of order.entries()) {
    const ask = { ...request, place: here ? null : request.place, topics: [topic], center: here || request.center };
    let result;
    if (topic === 'food') {
      const found = recommendFood({ restaurants, michelin, request: ask, from, limit: 12 }).filter(r => !used.has(keyOf(r)));
      result = request.michelin ? found[0] : here ? near(found) : found[0];
    } else {
      result = recommend({ rows, picks, request: ask, from, limit: 6 }).find(r => !used.has(keyOf(r)));
    }
    let fallback = false;
    if (!result && topic === 'food' && (request.foodKinds.length || here)) {
      // No place of that kind near this stop: say so and suggest the nearest place to eat instead.
      const any = recommendFood({ restaurants, michelin, request: { ...ask, foodKinds: [], michelin: false }, from, limit: 12 }).filter(r => !used.has(keyOf(r)));
      result = (here ? near(any) : null) || any[0];
      fallback = Boolean(result) && request.foodKinds.length > 0;
    }
    if (!result) continue;
    used.add(keyOf(result));
    stops.push({ slot: slots[i], topic, result, fallback });
    here = whereIs(result) || here;
  }
  return stops;
}

const COPY = {
  en: {
    title: 'Ask Captain Cat', placeholder: 'How are you feeling right now? (anxious, stressed, panicking, sad…)', send: 'Send', hello: 'Hi, I’m Captain Cat 🐾 I’m here to support your mental health and wellbeing. Tell me if you’re feeling anxious, panicking, stressed, angry, sad, or just want to talk.',
    examples: ['😮‍💨 I feel anxious', '💓 Having a panic attack', '😤 Feeling stressed or angry', '🌧️ I feel sad or depressed'],
    found: (icon, what, where) => `${icon} Here are ${what} ${where}:`, near: 'near you', around: c => `around ${c}`, inPlace: p => `in ${p}`,
    what: { beach: 'beaches', hiking: 'trails and mountains', nightmarket: 'night markets', museum: 'museums', hotspring: 'hot springs', temple: 'temples', oldstreet: 'old streets', waterfall: 'waterfalls', lake: 'lakes', nature: 'parks and nature spots', farm: 'farms', kids: 'family-friendly places', art: 'art and creative spots', cycling: 'cycling routes', indoor: 'indoor places' },
    none: 'I couldn’t find a matching place there. Try another area or a different activity.', unknown: 'I’m not sure what you’d like yet. Pick one of these, or tell me an activity and a city.',
    danger: 'That sounds like you might need help. Your safety comes first.', helpBtn: 'I need help', call: 'Call 119',
    tips: {
      beachWinter: 'From about October to April the sea is rough on many coasts. Enjoy the view, but don’t swim.',
      beachSwim: 'Only swim at beaches with lifeguards during their posted swimming season.',
      beachWind: 'It’s windy today: waves can be dangerous, so stay back from the water’s edge.',
      wet: 'Rain is likely on this day. You might choose another day or an indoor plan.',
      storm: 'Thunderstorms are forecast. Please choose an indoor plan for this day.',
      hike: 'Start early, bring water and tell someone your route.', hot: 'It will be hot: go early and bring water.',
      cool: 'It’s a cool day, perfect for a hot spring.', market: 'Night markets get busy after 19:00. Keep your bag in front.',
      free: 'I can’t check entry fees for every place; check the website before you go.'
    },
    distance: km => km < 1 ? 'under 1 km' : `${Math.round(km)} km`, maps: 'Directions', more: 'Ask again', ai: 'Captain Cat’s brain', basic: 'Basic (offline)',
    aiNote: 'AI mode sends your message and the places found here to the selected model service. Places always come from the official list.',
    aiFail: 'The AI service is unavailable, so here is my basic answer.', thinking: 'Captain Cat is thinking…', savedOnly: 'I can’t reach the AI service right now. The safety steps above still apply — they come from saved official guidance.', savedTag: 'Saved guidance',
    slow: 'That took too long, so I stopped waiting. The safety steps still work offline.', retry: 'Try again',
    savedMode: 'Offline · Saved guidance', savedReply: 'Saved guidance', offlineNow: 'Offline · Saved guidance', onlineWith: brain => `Online · ${brain}`
  },
  zh: {
    title: '問問船長貓', placeholder: '例如：「我想去海邊」', send: '送出', hello: '喵！告訴我你想做什麼：海邊、登山、夜市、博物館、溫泉……我幫你找適合的地方。',
    examples: ['我想去海邊', '今晚想逛夜市', '輕鬆的步道', '下雨了，想去室內'],
    found: (icon, what, where) => `${icon} 幫你找到${where}的${what}：`, near: '你附近', around: c => `${c}一帶`, inPlace: p => p,
    what: { beach: '海灘', hiking: '步道與山', nightmarket: '夜市', museum: '博物館', hotspring: '溫泉', temple: '寺廟', oldstreet: '老街', waterfall: '瀑布', lake: '湖泊', nature: '公園與自然景點', farm: '農場', kids: '親子景點', art: '藝文景點', cycling: '自行車道', indoor: '室內景點' },
    none: '這附近找不到符合的地方，換個地區或活動試試看。', unknown: '我還不確定你想去哪裡。可以選一個，或告訴我活動和城市。',
    danger: '聽起來你可能需要協助，安全最重要。', helpBtn: '我需要協助', call: '撥打 119',
    tips: { beachWinter: '大約 10 月到隔年 4 月，許多海岸浪大，看海就好，請勿下水。', beachSwim: '只在有救生員、公告開放期間的海水浴場游泳。',
      beachWind: '今天風大，浪可能很危險，請遠離水邊。', wet: '這天很可能下雨，可以改天或改室內行程。', storm: '預報有雷雨，這天請改室內行程。',
      hike: '早點出發、帶水，並告訴別人你的路線。', hot: '天氣熱，早點出發並帶水。', cool: '天氣涼，很適合泡溫泉。', market: '晚上 7 點後人潮多，包包請背在前面。', free: '我無法確認每個地方的票價，出發前請查看網站。' },
    distance: km => km < 1 ? '1 公里內' : `${Math.round(km)} 公里`, maps: '路線', more: '再問一次', ai: '船長貓的大腦', basic: '基本（離線）',
    aiNote: 'AI 模式會把你的訊息與找到的景點送到所選的模型服務。景點一律來自官方資料。', aiFail: 'AI 服務暫時無法使用，先給你基本回答。', thinking: '船長貓思考中…', savedOnly: '目前無法連線到 AI 服務。上方的安全步驟仍然適用，它們來自已儲存的官方指引。', savedTag: '已儲存指引',
    slow: '等太久了，我先停下來。離線的安全步驟仍可使用。', retry: '再試一次',
    savedMode: '離線 · 已儲存的指引', savedReply: '已儲存的指引', offlineNow: '離線 · 已儲存的指引', onlineWith: brain => `線上 · ${brain}`
  }
};
COPY.vi = { ...COPY.en,
  title: 'Hỏi Captain Cat', placeholder: 'VD: “Tôi muốn đi biển”', send: 'Gửi', hello: 'Meo! Bạn muốn làm gì nào: đi biển, leo núi, chợ đêm, bảo tàng, suối nước nóng… Mình sẽ tìm nơi phù hợp.',
  examples: ['Tôi muốn đi biển', 'Chợ đêm cho tối nay', 'Đường mòn đi bộ nhẹ nhàng', 'Trời mưa, muốn đi chỗ trong nhà'],
  found: (icon, what, where) => `${icon} Đây là ${what} ${where}:`, near: 'gần bạn', around: c => `quanh ${c}`, inPlace: p => `ở ${p}`,
  what: { beach: 'các bãi biển', hiking: 'đường mòn và núi', nightmarket: 'các chợ đêm', museum: 'các bảo tàng', hotspring: 'suối nước nóng', temple: 'các ngôi chùa, đền', oldstreet: 'các phố cổ', waterfall: 'các thác nước', lake: 'các hồ', nature: 'công viên và thiên nhiên', farm: 'các nông trại', kids: 'nơi vui chơi cho gia đình', art: 'điểm nghệ thuật, sáng tạo', cycling: 'đường đạp xe', indoor: 'các điểm trong nhà' },
  none: 'Mình chưa tìm thấy nơi phù hợp ở đó. Thử khu vực hoặc hoạt động khác nhé.', unknown: 'Mình chưa rõ bạn muốn đi đâu. Chọn một gợi ý, hoặc cho mình biết hoạt động và thành phố.',
  danger: 'Có vẻ bạn đang cần giúp đỡ. An toàn của bạn là trên hết.', helpBtn: 'Tôi cần giúp đỡ', call: 'Gọi 119',
  tips: { beachWinter: 'Khoảng tháng 10 đến tháng 4, biển nhiều nơi động mạnh. Ngắm biển thôi, đừng xuống tắm.', beachSwim: 'Chỉ tắm ở bãi có cứu hộ và trong mùa tắm biển được công bố.',
    beachWind: 'Hôm nay gió mạnh, sóng có thể nguy hiểm, hãy đứng xa mép nước.', wet: 'Ngày này nhiều khả năng mưa. Bạn có thể đổi ngày hoặc chọn chỗ trong nhà.', storm: 'Dự báo có dông. Hãy chọn kế hoạch trong nhà cho ngày này.',
    hike: 'Đi sớm, mang nước và báo cho người khác lộ trình của bạn.', hot: 'Trời nóng: đi sớm và mang nước.', cool: 'Trời mát, rất hợp để tắm suối nước nóng.', market: 'Chợ đêm đông sau 19:00. Đeo túi phía trước nhé.', free: 'Mình không kiểm tra được giá vé từng nơi; xem trang web trước khi đi.' },
  distance: km => km < 1 ? 'dưới 1 km' : `${Math.round(km)} km`, maps: 'Chỉ đường', more: 'Hỏi lại', ai: 'Bộ não của Captain Cat', basic: 'Cơ bản (ngoại tuyến)',
  aiNote: 'Chế độ AI gửi tin nhắn của bạn và các địa điểm tìm được tới dịch vụ model đã chọn. Địa điểm luôn lấy từ danh sách chính thức.',
  aiFail: 'Dịch vụ AI chưa sẵn sàng, đây là câu trả lời cơ bản của mình.', thinking: 'Captain Cat đang suy nghĩ…', savedOnly: 'Hiện không kết nối được dịch vụ AI. Các bước an toàn ở trên vẫn đúng — chúng đến từ hướng dẫn chính thức đã lưu.', savedTag: 'Hướng dẫn đã lưu',
  slow: 'Chờ quá lâu nên mình đã dừng. Các bước an toàn vẫn dùng được khi ngoại tuyến.', retry: 'Thử lại',
  savedMode: 'Ngoại tuyến · Hướng dẫn đã lưu', savedReply: 'Hướng dẫn đã lưu', offlineNow: 'Ngoại tuyến · Hướng dẫn đã lưu', onlineWith: brain => `Trực tuyến · ${brain}`
};
for (const [lang, what] of [['en', 'places to eat'], ['vi', 'quán ăn'], ['zh', '美食']]) COPY[lang].what.food = what;
// Food is easy to miss when the chips only show places, so it gets its own chips (with icons, like the topic chips).
COPY.en.examples = ['😮‍💨 I feel anxious', '💓 Having a panic attack', '😤 Feeling stressed or angry', '🌧️ I feel sad or depressed', '🌿 Quiet park to unwind'];
COPY.vi.examples = ['🏖️ Tôi muốn đi biển', '🌃 Chợ đêm cho tối nay', '🍜 Gần đây ăn gì ngon?', '😋 Quán Michelin ở Đài Bắc', '🥾 Đường mòn đi bộ nhẹ nhàng', '☔ Trời mưa, muốn đi chỗ trong nhà', '🗓️ Lên lịch: đi biển rồi ăn hải sản'];
COPY.zh.examples = ['🏖️ 我想去海邊', '🌃 今晚想逛夜市', '🍜 附近有什麼好吃的？', '😋 台北米其林小吃', '🥾 輕鬆的步道', '☔ 下雨了，想去室內', '🗓️ 行程：先去海邊，再吃海鮮'];
const FOOD_KIND_COPY = {
  en: { vegetarian: 'Vegetarian', seafood: 'Seafood', hotpot: 'Hot pot', beefnoodle: 'Beef noodles', noodles: 'Noodles', dumplings: 'Dumplings', cafe: 'Café', dessert: 'Desserts', snacks: 'Street food', japanese: 'Japanese', korean: 'Korean', bbq: 'Barbecue', breakfast: 'Breakfast', hakka: 'Hakka food', taiwanese: 'Taiwanese', chinese: 'Chinese', southeast: 'Southeast Asian', international: 'Western / international' },
  vi: { vegetarian: 'Món chay', seafood: 'Hải sản', hotpot: 'Lẩu', beefnoodle: 'Mì bò', noodles: 'Mì', dumplings: 'Há cảo, bánh bao', cafe: 'Cà phê', dessert: 'Tráng miệng', snacks: 'Ăn vặt', japanese: 'Món Nhật', korean: 'Món Hàn', bbq: 'Đồ nướng', breakfast: 'Bữa sáng', hakka: 'Món Khách Gia', taiwanese: 'Món Đài Loan', chinese: 'Món Hoa', southeast: 'Món Đông Nam Á', international: 'Món Âu / quốc tế' },
  zh: { vegetarian: '素食', seafood: '海鮮', hotpot: '火鍋', beefnoodle: '牛肉麵', noodles: '麵食', dumplings: '包子餃子', cafe: '咖啡', dessert: '甜點', snacks: '小吃', japanese: '日式', korean: '韓式', bbq: '燒烤', breakfast: '早餐', hakka: '客家菜', taiwanese: '台菜', chinese: '中式料理', southeast: '東南亞料理', international: '西式／異國料理' } };
Object.assign(COPY.en, { foodKind: FOOD_KIND_COPY.en,
  foodFound: (kind, where) => `🍜 Places to eat${kind ? ` · ${kind}` : ''} ${where}:`, foodNone: 'I couldn’t find a matching place to eat there. Try another kind of food or a city.',
  noMichelinHere: 'The MICHELIN Guide covers Taipei, New Taipei, Taichung, Tainan, Kaohsiung and Hsinchu. I found none that match here; try another kind of food, or ask “places to eat” for the official restaurant list.',
  award: { bib: '😋 MICHELIN Bib Gourmand', '1star': '⭐ 1 MICHELIN star', '2star': '⭐⭐ 2 MICHELIN stars', '3star': '⭐⭐⭐ 3 MICHELIN stars' },
  michelinNote: date => `MICHELIN places: names and links from the MICHELIN Guide Taiwan (checked ${date}). Open the link to read the review and check it is still listed. Starred restaurants are expensive and usually need a booking.`,
  restaurantNote: 'Other restaurants: official Taiwan Tourism Administration list. Few Taipei restaurants are in it. Check opening hours before you go.' });
Object.assign(COPY.vi, { foodKind: FOOD_KIND_COPY.vi,
  foodFound: (kind, where) => `🍜 Chỗ ăn${kind ? ` · ${kind}` : ''} ${where}:`, foodNone: 'Mình chưa tìm thấy quán phù hợp ở đó. Thử món khác hoặc thành phố khác nhé.',
  noMichelinHere: 'MICHELIN Guide có ở Đài Bắc, Tân Bắc, Đài Trung, Đài Nam, Cao Hùng và Tân Trúc. Ở đây mình không thấy quán phù hợp; thử món khác hoặc hỏi “quán ăn” để xem danh sách chính thức.',
  award: { bib: '😋 MICHELIN Bib Gourmand', '1star': '⭐ 1 sao MICHELIN', '2star': '⭐⭐ 2 sao MICHELIN', '3star': '⭐⭐⭐ 3 sao MICHELIN' },
  michelinNote: date => `Quán Michelin: tên và link lấy từ MICHELIN Guide Đài Loan (kiểm tra ngày ${date}). Bấm link để đọc đánh giá và xem quán còn trong danh sách không. Quán có sao thường đắt và cần đặt bàn trước.`,
  restaurantNote: 'Các quán khác: danh sách chính thức của Cục Du lịch Đài Loan, có rất ít quán ở Đài Bắc. Kiểm tra giờ mở cửa trước khi đi.' });
Object.assign(COPY.zh, { foodKind: FOOD_KIND_COPY.zh,
  foodFound: (kind, where) => `🍜 ${where}的美食${kind ? `・${kind}` : ''}：`, foodNone: '找不到符合的餐廳，換個料理或城市試試。',
  noMichelinHere: '米其林指南涵蓋臺北、新北、臺中、臺南、高雄與新竹，這裡找不到符合的餐廳。換個料理，或問「美食」看官方餐廳清單。',
  award: { bib: '😋 米其林必比登', '1star': '⭐ 米其林一星', '2star': '⭐⭐ 米其林二星', '3star': '⭐⭐⭐ 米其林三星' },
  michelinNote: date => `米其林餐廳：名稱與連結來自米其林指南台灣（查核日 ${date}）。出發前請開連結確認仍在名單中。星級餐廳價位高，通常需訂位。`,
  restaurantNote: '其他餐廳：交通部觀光署官方資料，臺北市餐廳收錄很少。出發前請確認營業時間。' });
COPY.en.one = { food: 'Place to eat', beach: 'Beach', hiking: 'Trail / mountain', nightmarket: 'Night market', museum: 'Museum', hotspring: 'Hot spring', temple: 'Temple', oldstreet: 'Old street', waterfall: 'Waterfall', lake: 'Lake', nature: 'Park / nature', farm: 'Farm', kids: 'Family spot', art: 'Art space', cycling: 'Cycling route', indoor: 'Indoor place' };
COPY.vi.one = { food: 'Quán ăn', beach: 'Bãi biển', hiking: 'Đường mòn / núi', nightmarket: 'Chợ đêm', museum: 'Bảo tàng', hotspring: 'Suối nước nóng', temple: 'Chùa / miếu', oldstreet: 'Phố cổ', waterfall: 'Thác nước', lake: 'Hồ', nature: 'Công viên / thiên nhiên', farm: 'Nông trại', kids: 'Chỗ cho gia đình', art: 'Không gian nghệ thuật', cycling: 'Đường đạp xe', indoor: 'Địa điểm trong nhà' };
COPY.zh.one = { food: '餐廳', beach: '海灘', hiking: '步道／登山', nightmarket: '夜市', museum: '博物館', hotspring: '溫泉', temple: '寺廟', oldstreet: '老街', waterfall: '瀑布', lake: '湖泊', nature: '公園／自然', farm: '農場', kids: '親子景點', art: '藝文空間', cycling: '自行車道', indoor: '室內景點' };
for (const [lang, show, place] of [['en', 'Chinese name, to show locals or taxi drivers', 'Attraction'], ['vi', 'Tên tiếng Trung, đưa cho người địa phương hoặc tài xế taxi xem', 'Điểm tham quan'], ['zh', '', '景點']]) Object.assign(COPY[lang], { showLocals: show, place });
// Four brains: saved guidance on the device, Ollama on this computer, Google Gemini, Groq.
// "Saved guidance" rather than "keywords": what it answers from is Taiwan government
// guidance cached on the device, which is the honest description and the useful one.
Object.assign(COPY.en, { basic: 'Offline · Saved guidance', ollama: 'AI · Ollama (on this computer)', gemini: 'AI · Google Gemini', groq: 'AI · Groq',
  aiNote: 'Ollama runs on this computer: your message stays here. Places always come from the official lists; the AI only reads your request and writes the answer.',
  geminiNote: 'Gemini sends your message, the places found and the weather to Google (and Mem0 if enabled; no location is sent). On the free tier Google may use this to improve its products. Recommendations use the app’s lists first. Groq may search online for additional options or directions.',
  groqNote: 'Groq sends your message, the places found and the weather to Groq (and Mem0 if enabled; no location is sent). Recommendations use the app’s lists first. Groq may search online for additional options or directions.' });
Object.assign(COPY.vi, { basic: 'Ngoại tuyến · Hướng dẫn đã lưu', ollama: 'AI · Ollama (trên máy này)', gemini: 'AI · Google Gemini', groq: 'AI · Groq',
  aiNote: 'Ollama chạy trên máy này: tin nhắn không gửi đi đâu. Địa điểm luôn lấy từ danh sách chính thức; AI chỉ đọc yêu cầu và viết câu trả lời.',
  geminiNote: 'Gemini gửi tin nhắn, các địa điểm tìm được và thời tiết tới Google (và Mem0 nếu bật; không gửi vị trí). Với gói miễn phí, Google có thể dùng dữ liệu này để cải thiện sản phẩm. Địa điểm luôn lấy từ danh sách chính thức.',
  groqNote: 'Groq gửi tin nhắn, các địa điểm tìm được và thời tiết tới Groq (và Mem0 nếu bật; không gửi vị trí). Địa điểm luôn lấy từ danh sách chính thức.' });
Object.assign(COPY.zh, { basic: '離線・已儲存的指引', ollama: 'AI・Ollama（本機）', gemini: 'AI・Google Gemini', groq: 'AI・Groq',
  aiNote: 'Ollama 在這台電腦上執行，訊息不會傳出。景點一律來自官方資料，AI 只負責理解需求與撰寫回答。',
  geminiNote: 'Gemini 會把你的訊息、找到的地點與天氣傳給 Google（若有啟用 Mem0 也會同步記憶，不含位置）。免費方案下 Google 可能用這些資料改善產品。景點一律來自官方資料。',
  groqNote: 'Groq 會把你的訊息、找到的地點與天氣傳給 Groq（若有啟用 Mem0 也會同步記憶，不含位置）。景點一律來自官方資料。' });
Object.assign(COPY.en, { foodFallback: k => `I couldn’t find ${k} food near there in my lists, so here is the nearest place to eat instead.`,
  unknownFood: w => `I don’t have a list for “${w}” food yet, so here are good places to eat nearby.`,
  rainPlan: p => `☔ Rain is likely (${p}%). Outdoor stops can be wet or unsafe: check the forecast, pick another day, or ask me for an indoor plan.` });
Object.assign(COPY.vi, { foodFallback: k => `Mình không tìm thấy quán ${k.toLowerCase()} gần đó trong dữ liệu, nên gợi ý quán ăn gần nhất thay thế.`,
  unknownFood: w => `Mình chưa có danh sách quán “${w}”, nên gợi ý các quán ăn ngon gần đây.`,
  rainPlan: p => `☔ Khả năng mưa cao (${p}%). Điểm ngoài trời có thể ướt hoặc không an toàn: xem lại dự báo, chọn ngày khác, hoặc hỏi mình lịch trình trong nhà.` });
Object.assign(COPY.zh, { foodFallback: k => `附近找不到${k}，改推薦最近的餐廳。`, unknownFood: w => `目前沒有「${w}」的餐廳清單，先推薦附近的美食。`,
  rainPlan: p => `☔ 降雨機率高（${p}%）。戶外行程可能濕滑或不安全：請再看天氣、改天，或請我排室內行程。` });
const OUTDOOR_TOPICS = new Set(['beach', 'hiking', 'waterfall', 'nature', 'lake', 'cycling', 'farm', 'oldstreet', 'nightmarket']);
Object.assign(COPY.en, { slot: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' }, planMade: 'Here is a day plan for you. I also put it in “Your day plan” below.', planSee: 'See the plan ↓', planNone: 'I couldn’t find places for that plan. Try naming a city, for example “beach then seafood in Keelung”.', planPart: 'I couldn’t find a place for every part, so the plan is shorter.' });
Object.assign(COPY.vi, { slot: { morning: 'Buổi sáng', afternoon: 'Buổi chiều', evening: 'Buổi tối' }, planMade: 'Đây là lịch trình cho bạn. Mình cũng đưa nó vào mục “Lịch trình trong ngày” bên dưới.', planSee: 'Xem lịch trình ↓', planNone: 'Mình chưa tìm được chỗ cho lịch trình này. Thử thêm tên thành phố, ví dụ “đi biển rồi ăn hải sản ở Cơ Long”.', planPart: 'Mình không tìm được chỗ cho mọi hoạt động nên lịch trình ngắn hơn.' });
Object.assign(COPY.zh, { slot: { morning: '上午', afternoon: '下午', evening: '晚上' }, planMade: '幫你排好一天的行程，也放在下方「今日行程」裡了。', planSee: '查看行程 ↓', planNone: '找不到符合這個行程的地點，試著加上城市，例如「基隆海邊然後吃海鮮」。', planPart: '有些活動找不到地點，所以行程比較短。' });
Object.assign(COPY.en, { mic: 'Speak to Captain Cat', listening: '🎤 Listening… Speech may be sent to your browser’s speech service.', micBlocked: 'Microphone access is blocked. You can type instead.', micFail: 'Voice input is not available right now. You can type instead.' });
Object.assign(COPY.vi, { mic: 'Nói với Captain Cat', listening: '🎤 Đang nghe… Giọng nói có thể được gửi tới dịch vụ nhận dạng của trình duyệt.', micBlocked: 'Micro đang bị chặn. Bạn có thể gõ thay thế.', micFail: 'Hiện chưa dùng được giọng nói. Bạn có thể gõ thay thế.' });
Object.assign(COPY.zh, { mic: '對船長貓說話', listening: '🎤 聆聽中…語音可能會傳送給瀏覽器的語音服務。', micBlocked: '麥克風權限被封鎖，請改用文字輸入。', micFail: '目前無法使用語音輸入，請改用文字輸入。' });
Object.assign(COPY.en, { switching: 'Switching to “I need help” mode…', stay: 'I’m OK, stay here', stayed: 'OK, staying here. The buttons below still work any time.',
  handoff: q => `Captain Cat brought you here because you wrote: “${q}”`, safeNow: 'I’m safe now · back to exploring', personalTitle: 'Someone may be following or threatening you' });
Object.assign(COPY.zh, { switching: '正在切換到「我需要幫助」模式…', stay: '我沒事，留在這裡', stayed: '好的，留在這裡。下方按鈕隨時可用。',
  handoff: q => `船長貓帶你來這裡，因為你寫了：「${q}」`, safeNow: '我已經安全了・回到探索', personalTitle: '可能有人跟蹤或威脅你' });
Object.assign(COPY.vi, { switching: 'Đang chuyển sang chế độ “Tôi cần giúp đỡ”…', stay: 'Tôi ổn, ở lại đây', stayed: 'Được, ở lại đây. Các nút bên dưới vẫn dùng được bất cứ lúc nào.',
  handoff: q => `Captain Cat đưa bạn đến đây vì bạn viết: “${q}”`, safeNow: 'Tôi đã an toàn · quay lại khám phá', personalTitle: 'Có thể có người đang theo dõi hoặc đe dọa bạn' });
Object.assign(COPY.en, {
  unknown: 'I’m here with you 🐾 You can tell me how you’re feeling (anxious, stressed, panicking, angry, sad), ask a general question, or ask for a calm place nearby.',
  mentalHealth: {
    panic: { lead: 'That sounds intense. Let’s take one step at a time.',
      steps: ['If it feels comfortable, sit somewhere steady and let your breathing slow gently.', 'Look around and name 3 things you can see, 2 things you can touch, and 1 sound you hear.', 'Drop your shoulders, unclench your jaw, and take one slow sip of water if you have some.'] },
    anxiety: { lead: 'It’s okay to feel anxious. Let’s slow things down one small step at a time.',
      steps: ['Take three slow, steady breaths—longer on the exhale than the inhale.', 'Separate what needs action right now from what can wait until later today.', 'Pick one tiny, doable thing for the next 10 minutes (water, fresh air, or a quiet seat).'] },
    anger: { lead: 'Feeling angry or frustrated is valid. Give yourself a moment before reacting.',
      steps: ['Step away from the trigger or screen for 2–3 minutes if you can.', 'Exhale slowly, unclench your hands, and let your shoulders drop.', 'Release the tension safely—take a brisk walk, splash cool water on your face, or write out what’s bothering you.'] },
    stress: { lead: 'You’re carrying a lot right now. You don’t have to solve everything at once.',
      steps: ['Pause for 60 seconds and take five slow breaths.', 'Write down the top one or two things that actually matter today and let the rest wait.', 'Drink some water, stretch your neck and shoulders, and give yourself permission to rest.'] },
    sadness: { lead: 'I’m really sorry you’re feeling down. You don’t have to force yourself to be cheerful.',
      steps: ['Be gentle with yourself today—low energy is okay.', 'If you can, get a little daylight, a warm drink, or sit somewhere peaceful.', 'Consider sending a short message to someone you trust, even just to say hi.'] },
    crisis: { lead: 'I’m glad you told me. This sounds painful, and you deserve support right now.',
      steps: ['If you have already hurt yourself or might act soon, call 119 in Taiwan now.', 'If you can, get near someone you trust and move away from anything you might use to hurt yourself.', 'You can also call Taiwan’s 24-hour support line at 1925. Are you in immediate danger right now?'] }
  },
  calmHint: 'If a gentle change of scenery helps, or if you need urgent support:',
  unsafeHint: 'If you feel unsafe or something happened:', call110: 'Call police 110', urgencyAsk: 'Are you in immediate danger right now?', urgencyNo: 'Thank you for telling me. I am here — tell me what is on your mind.', tellSomeone: 'Message someone',
  personal: 'Your safety comes first. If you think someone is following or threatening you:',
  personalSteps: ['If you are in immediate danger, call the police on 110.', 'Go to a busy, well-lit place. A 24-hour convenience store (7-Eleven, FamilyMart) has staff who can help you call the police.',
    'Don’t lead them to your home or hotel.', 'Call or message someone you trust and share where you are.'] });
Object.assign(COPY.zh, {
  unknown: '嗯，我沒聽懂 🐾 我最擅長幫你找好去處，試試「台北附近的海邊」或「今晚的夜市」。',
  unsafeHint: '如果你覺得不安全或發生了狀況：', call110: '撥打 110 報警', urgencyAsk: '你現在有立即危險嗎？', urgencyNo: '謝謝你告訴我。我在這裡，想聊聊發生什麼事嗎？', tellSomeone: '傳訊息給親友',
  personal: '你的安全最重要。如果你覺得有人跟蹤或威脅你：',
  personalSteps: ['若有立即危險，請撥打 110 報警。', '前往人多、明亮的地方。24 小時便利商店（7-ELEVEN、全家）有店員可協助你報警。', '不要把對方引到你的住處或飯店。', '打電話或傳訊息給信任的人，告訴對方你在哪裡。'] });
Object.assign(COPY.vi, {
  unknown: 'Hmm, mình chưa hiểu ý bạn 🐾 Mình giỏi nhất là tìm chỗ đi chơi. Thử “biển gần Đài Bắc” hoặc “chợ đêm tối nay” nhé.',
  unsafeHint: 'Nếu bạn thấy không an toàn hoặc có chuyện xảy ra:', call110: 'Gọi cảnh sát 110', urgencyAsk: 'Bạn có đang gặp nguy hiểm ngay lúc này không?', urgencyNo: 'Cảm ơn bạn đã cho tôi biết. Tôi ở đây — hãy kể tôi nghe nhé.', tellSomeone: 'Nhắn cho người thân',
  personal: 'An toàn của bạn là trên hết. Nếu bạn nghĩ có người đang theo dõi hoặc đe dọa bạn:',
  personalSteps: ['Nếu đang gặp nguy hiểm ngay, hãy gọi cảnh sát 110.', 'Đi đến nơi đông người, sáng đèn. Cửa hàng tiện lợi 24 giờ (7-Eleven, FamilyMart) có nhân viên có thể giúp bạn gọi cảnh sát.',
    'Đừng dẫn họ về nhà hay khách sạn của bạn.', 'Gọi hoặc nhắn cho người bạn tin tưởng và cho họ biết bạn đang ở đâu.'] });
export const chatText = lang => COPY[lang] || COPY.en;

// Weather- and season-aware tips for the request (day is the selected forecast day, may be null).
export function tipsFor(request, day, lang = 'en', month = new Date().getMonth() + 1) {
  const t = chatText(lang).tips, tips = [];
  const has = id => request.topics.includes(id);
  if (day?.code >= 95) tips.push(t.storm);
  else if (day && day.rain >= 60 && !has('indoor') && !has('museum')) tips.push(t.wet);
  if (has('beach')) {
    if (day && day.wind >= 39) tips.push(t.beachWind);
    tips.push(month >= 10 || month <= 4 ? t.beachWinter : t.beachSwim);
  }
  if (has('hiking') || has('waterfall')) tips.push(day?.max >= 31 ? t.hot : t.hike);
  if (has('hotspring') && day && day.max <= 22) tips.push(t.cool);
  if (has('nightmarket')) tips.push(t.market);
  if (has('free') || request.free) tips.push(t.free);
  return tips;
}

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// `mode` was read here without being a parameter or in scope, so every plan stop threw a
// ReferenceError out of stopView: that was the hang. Its sibling took a mode and then
// hardcoded transit, so asking to walk somewhere still returned transit directions.
const directions = (lat, lon, mode = 'transit') => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=${mode}`;
const directionsTo = (text, origin = '', mode = 'transit') => `https://www.google.com/maps/dir/?api=1${origin ? `&origin=${encodeURIComponent(origin)}` : ''}&destination=${encodeURIComponent(text)}&travelmode=${mode}`;
let restaurantData, michelinData;
const loadJson = url => fetch(url).then(r => { if (!r.ok) throw Error(url); return r.json(); });
export const loadRestaurants = () => (restaurantData ||= loadJson('./assets/restaurants-official.json').catch(e => { restaurantData = null; throw e; }));
export const loadMichelin = () => (michelinData ||= loadJson('./assets/michelin-picks.json').catch(() => ({ picks: [] })));

// The chat card. getContext() returns { rows: Promise, picks, from:{lat,lon}, cityName, located, day }.
export function mountChat(host, lang, getContext) {
  const t = chatText(lang), abort = new AbortController();
  let brain = 'groq', userId = 'safeready-guest', lastRequest = null, lastTransit = null, awaitingCrisisCheck = false;
  // Holds the original report while one urgency question is outstanding, so an answer of
  // "yes" carries that report into I need help instead of asking the person to retype it.
  let awaitingUrgency = null;
  // Every wait needs an end. Without a deadline a request that never settles leaves the
  // person watching typing dots with no way to tell that nothing is coming.
  const deadline = (ms = 20000) => AbortSignal.any([abort.signal, AbortSignal.timeout(ms)]);
  const withinTime = (work, ms = 15000) => Promise.race([work,
    new Promise((_, reject) => { const timer = setTimeout(() => reject(Error('slow')), ms); work.finally?.(() => clearTimeout(timer)); })]);
  // A dead end needs a way out: the button re-asks the same question through the chip path.
  const retryCard = (text, ask) => `<p>${esc(text)}</p><p><button type="button" class="chip chat-retry" data-ask="${esc(ask)}">${esc(t.retry)}</button></p>`;
  let busy = false, livePending = null;
  try {
    brain = localStorage.getItem('sr-chat-brain') || 'groq';
    userId = localStorage.getItem('sr-mem0-uid') || '';
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(userId)) {
      userId = 'sr-' + (globalThis.crypto?.randomUUID?.().slice(0, 12) || Math.random().toString(36).slice(2, 14));
      localStorage.setItem('sr-mem0-uid', userId);
    }
  } catch {}
  host.innerHTML = `<section class="card chat-card" aria-labelledby="chat-title">
    <div class="chat-head">
      <div class="chat-head-peer">
        <img src="./assets/captain-cat.webp" alt="" width="46" height="46">
        <div>
          <h2 id="chat-title">${esc(t.title)}</h2>
          <span class="chat-status" id="chat-status" role="status"><span class="chat-online-dot" id="chat-dot" aria-hidden="true"></span> <span id="chat-status-text"></span></span>
        </div>
      </div>
      <label class="chat-brain">${esc(t.ai)} <select id="chat-brain"><option value="basic">${esc(t.basic)}</option><option value="local">${esc(t.ollama)}</option><option value="gemini">${esc(t.gemini)}</option><option value="groq">${esc(t.groq)}</option></select></label>
    </div>
    <ol class="chat-log" id="chat-log" aria-live="polite"></ol>
    <div class="chat-examples" id="chat-examples">${t.examples.map(x => `<button type="button" class="chip">${esc(x)}</button>`).join('')}</div>
    <form class="chat-form" id="chat-form"><input type="text" id="chat-input" maxlength="500" autocomplete="off" placeholder="${esc(t.placeholder)}" aria-label="${esc(t.title)}">
      <button class="btn chat-mic" type="button" id="chat-mic" aria-label="${esc(t.mic)}" title="${esc(t.mic)}" hidden>🎤</button>
      <button class="btn btn-primary chat-send" type="submit">${esc(t.send)}</button></form>
    <small class="chat-note" id="chat-note"></small></section>`;
  const $ = s => host.querySelector(s), log = $('#chat-log');
  $('#chat-brain').value = brain;
  if (!['basic', 'local', 'gemini', 'groq'].includes(brain)) brain = 'basic';  // e.g. the removed CGU Cloud option
  $('#chat-brain').value = brain;
  const note = () => { $('#chat-note').textContent = brain === 'basic' ? '' : brain === 'gemini' ? t.geminiNote : brain === 'groq' ? t.groqNote : t.aiNote; };
  // The badge used to read "Online" whatever was selected and whatever the network was
  // doing, which is the one thing it must never do: it is the person's only cue to whether
  // an answer can reach a model or comes from the guidance saved on the device.
  const brainNames = { basic: t.savedReply, local: 'Ollama', gemini: 'Google Gemini', groq: 'Groq' };
  const showStatus = () => {
    const saved = brain === 'basic' || !navigator.onLine;
    $('#chat-status-text').textContent = saved ? t.offlineNow : t.onlineWith(brainNames[brain]);
    $('#chat-dot').className = saved ? 'chat-offline-dot' : 'chat-online-dot';
  };
  note();
  showStatus();
  window.addEventListener('online', showStatus);
  window.addEventListener('offline', showStatus);
  abort.signal.addEventListener('abort', () => {
    window.removeEventListener('online', showStatus);
    window.removeEventListener('offline', showStatus);
  });
  $('#chat-brain').onchange = e => { brain = e.target.value; try { localStorage.setItem('sr-chat-brain', brain); } catch {} note(); showStatus(); };
  const add = (who, html) => {
    const li = document.createElement('li'); li.className = 'msg ' + who; li.innerHTML = html;
    log.append(li); log.scrollTop = log.scrollHeight;
    // The bubble is already in the log and readable; this only replays its arrival.
    enter(li, { y: 8 });
    return li;
  };
  add('bot', `<p>${esc(t.hello)}</p>`);

  const suggestions = () => `<div class="chat-examples">${['😮‍💨 I feel anxious', '💓 Having a panic attack', '😤 Feeling stressed', '🌧️ I feel sad', '🌿 ' + t.what.nature].map(label => `<button type="button" class="chip" data-ask="${esc(label)}">${esc(label)}</button>`).join('')}</div>
    <p class="hint">${esc(t.unsafeHint)} <a href="#guide">${esc(t.helpBtn)}</a></p>`;
  const weatherLabel = (code, l) => {
    const k = code === 0 ? 0 : code <= 3 ? 1 : code <= 48 ? 2 : code <= 67 ? 3 : code <= 77 ? 4 : code <= 82 ? 5 : code <= 86 ? 6 : code <= 99 ? 7 : 8;
    return ({ en: ['Clear', 'Cloudy', 'Fog', 'Rain', 'Snow', 'Showers', 'Snow showers', 'Thunderstorm', 'Conditions'],
      zh: ['晴朗', '多雲', '霧', '降雨', '降雪', '陣雨', '陣雪', '雷雨', '天氣'],
      vi: ['Trời quang', 'Nhiều mây', 'Sương mù', 'Mưa', 'Tuyết', 'Mưa rào', 'Tuyết rào', 'Dông', 'Thời tiết'] })[l]?.[k] || 'Conditions';
  };
  const language = lang === 'zh' ? '繁體中文' : lang === 'vi' ? 'Tiếng Việt' : 'English';
  const formatReply = value => esc(value).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n+/g, '<br>');
  const sourceLinks = sources => (sources || []).filter(source => /^https:\/\//i.test(source.url)).map(source =>
    `<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title || source.url)} ↗</a></li>`).join('');
  async function answerWeather(request, ctx, pending) {
    const cwa = '<a href="https://www.cwa.gov.tw/" target="_blank" rel="noopener noreferrer">CWA ↗</a>';
    try {
      const forecast = await ctx.forecast?.(request, { signal: abort.signal });
      const d = forecast?.day;
      if (!d || ![d.min, d.max, d.code].every(Number.isFinite)) throw Error('forecast unavailable');
      const place = forecast.label[lang === 'zh' ? 1 : lang === 'vi' ? 2 : 0] || areaName(request.place, lang);
      const range = `${Math.round(d.min)}–${Math.round(d.max)} °C`;
      const rain = Number.isFinite(d.rain) ? `${d.rain}%` : '—';
      const current = request.weatherDay === 0 && Number.isFinite(forecast.current?.temp) ? Math.round(forecast.current.temp) + ' °C' : '';
      const cond = weatherLabel(d.code, lang);
      const msg = lang === 'zh' ? `${place} ${d.date}：${cond}，${range}，降雨機率 ${rain}。${current ? '目前 ' + current + '。' : ''}`
        : lang === 'vi' ? `${place}, ${d.date}: ${cond}, ${range}, khả năng mưa ${rain}.${current ? ' Hiện tại ' + current + '.' : ''}`
        : `${place}, ${d.date}: ${cond}, ${range}, ${rain} chance of rain.${current ? ' Currently ' + current + '.' : ''}`;
      pending.innerHTML = `<p>${esc(msg)}</p><p class="hint">Open-Meteo · ${cwa}</p>`;
    } catch {
      if (abort.signal.aborted) return;
      const fail = lang === 'zh' ? '目前無法取得天氣預報，請查看中央氣象署。'
        : lang === 'vi' ? 'Hiện chưa tải được dự báo. Bạn có thể xem dự báo chính thức từ CWA.'
        : 'I couldn’t load that forecast. You can check Taiwan’s official forecasts and warnings below.';
      pending.innerHTML = `<p>${esc(fail)}</p><p class="hint">${cwa}</p>`;
    }
  }
  async function answerTransit(request, pending, message) {
    const { origin, destination } = request.transit;
    if (!destination) {
      pending.textContent = lang === 'zh' ? '你要前往哪裡？也可以告訴我出發地。' : lang === 'vi' ? 'Bạn muốn đi đâu? Bạn cũng có thể cho biết điểm xuất phát.' : 'Where would you like to go? Include your starting point if you know it.';
      return;
    }
    const mode = /\b(walk|walking|on foot)\b/i.test(message) ? 'walking' : /\b(drive|driving|by car)\b/i.test(message) ? 'driving' : 'transit';
    const mapsUrl = directionsTo(`${destination}, Taiwan`, origin ? `${origin}, Taiwan` : '', mode);
    const mapsLink = `<p><a class="btn" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">Google Maps ↗</a></p>`;
    const startingPoint = lang === 'zh' ? '告訴我你的出發地，我可以幫你查路線。' : lang === 'vi' ? 'Hãy cho mình biết điểm xuất phát để tìm tuyến đường.' : 'Where are you starting from?';
    if (!origin) {
      const taipei101 = /^taipei 101(?: observatory)?$|^臺北101$|^台北101$/i.test(destination);
      const arrival = lang === 'zh' ? '搭捷運淡水信義線（紅線）到台北101／世貿站，從 4 號出口出站。'
        : lang === 'vi' ? 'Đi MRT tuyến đỏ đến ga Taipei 101/World Trade Center, lối ra số 4.'
        : 'Take the MRT Red Line to Taipei 101/World Trade Center and use Exit 4.';
      pending.innerHTML = `${taipei101 && mode === 'transit' ? `<p>${esc(arrival)} <a href="https://www.taipei-101.com.tw/en/access" target="_blank" rel="noopener noreferrer">Taipei 101 ↗</a></p>` : ''}<p>${esc(startingPoint)}</p>${mapsLink}`;
      lastTransit = { destination, message };
      return;
    }
    pending.innerHTML = mapsLink;
    if (brain !== 'groq') return;
    try {
      const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: deadline(),
        body: JSON.stringify({ mode: 'route', provider: brain, language, text: message, origin, destination }) });
      if (!response.ok) return;
      const data = await response.json();
      const links = sourceLinks(data.sources);
      if (data.text && links) pending.innerHTML = `<p>${formatReply(data.text)}</p><ul>${links}</ul>${mapsLink}`;
    } catch {}
  }
  async function answerFood(request, ctx, pending, message) {
    let restaurants, michelin;
    try { [restaurants, michelin] = await Promise.all([loadRestaurants(), loadMichelin()]); } catch { pending.innerHTML = `<p>${esc(t.none)}</p>`; return; }
    const results = recommendFood({ restaurants: restaurants.rows, michelin: michelin.picks, request, from: ctx.from });
    const kind = request.foodKinds[0];
    const wantOutside = brain === 'groq' && (request.outsideList || !results.length);
    const where = request.place ? t.inPlace(areaName(request.place, lang)) : ctx.located ? t.near : t.around(ctx.cityName);
    if (!results.length && !wantOutside) { pending.innerHTML = `<p>${esc(request.michelin ? t.noMichelinHere : t.foodNone)}</p>`; return; }
    const cards = results.length ? `<ul class="chat-results">${results.map(r => {
      if (r.kind === 'michelin') {
        const city = areaName(r.pick.city, 'en');
        return `<li><strong lang="en">${esc(r.pick.name)}</strong><small class="michelin">${esc(t.award[r.pick.award])} · ${esc(areaName(r.pick.city, lang))} · ${esc(t.foodKind[r.pick.food[0]])}</small>
          <span class="inline"><a href="${esc(r.pick.url)}" target="_blank" rel="noopener noreferrer">MICHELIN ↗</a> <a href="${directionsTo(r.pick.name + ', ' + city + ', Taiwan')}" target="_blank" rel="noopener noreferrer">${esc(t.maps)} ↗</a></span></li>`;
      }
      const [, zh, city, town, lat, lon, , , , romanized] = r.row, k = foodKindOf(r.row);
      const title = lang === 'zh' ? zh : romanized || zh;
      const label = `${k ? '🍽️ ' + t.foodKind[k] + ' · ' : ''}${lang === 'zh' ? city + town : areaName(city, lang)} · ${t.distance(r.km)}`;
      return `<li><strong lang="${lang === 'zh' || !romanized ? 'zh-Hant' : lang}">${esc(title)}</strong>${lang !== 'zh' ? `<small class="zh-name" lang="zh-Hant" title="${esc(t.showLocals)}">${esc(zh)}</small>` : ''}
        <small>${esc(label)}</small><a href="${directions(lat, lon)}" target="_blank" rel="noopener noreferrer">${esc(t.maps)} ↗</a></li>`;
    }).join('')}</ul>` : '';
    const hasStars = results.some(r => r.kind === 'michelin');
    const notes = [hasStars ? t.michelinNote(michelin.checked) : '', results.some(r => r.kind === 'restaurant') ? t.restaurantNote : ''].filter(Boolean);
    const basic = `<p>${esc(t.foodFound(kind ? t.foodKind[kind] : '', where))}</p>${cards}<ul class="chat-tips">${notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="chat-examples"><button type="button" class="chip" data-ask="${esc(TOPICS.nightmarket.icon + ' ' + t.what.nightmarket)}">${TOPICS.nightmarket.icon} ${esc(t.what.nightmarket)}</button></div>`;
    if (brain === 'basic') { pending.innerHTML = basic; return; }
    try {
      const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: deadline(),
        body: JSON.stringify({ mode: 'concierge', allowOutside: wantOutside, area: request.place ? areaName(request.place, 'en') : ctx.cityName, provider: brain, userId, language: lang === 'zh' ? '繁體中文' : lang === 'vi' ? 'Tiếng Việt' : 'English', text: message,
          places: results.map(r => r.kind === 'michelin' ? { name: r.pick.name, type: chatText('en').award[r.pick.award] + ', ' + r.pick.cuisine, area: areaName(r.pick.city, 'en') }
            : { name: (r.row[9] ? r.row[9] + ' (' + r.row[1] + ')' : r.row[1]), type: 'restaurant' + (foodKindOf(r.row) ? ', ' + chatText('en').foodKind[foodKindOf(r.row)] : ''), area: r.row[2] + r.row[3], km: Math.round(r.km) }),
          tips: notes }) });
      if (!response.ok) throw Error();
      const data = await response.json();
      pending.innerHTML = `${wantOutside ? cards : ''}<p>${formatReply(data.text)}</p>${wantOutside ? `<ul>${sourceLinks(data.sources)}</ul>` : cards}<small class="hint">AI · ${esc(data.provider)}</small>`;
    } catch {
      if (abort.signal.aborted) return;
      if (!results.length) { pending.innerHTML = `<p class="hint">${esc(t.aiFail)}</p><p>${esc(request.michelin ? t.noMichelinHere : t.foodNone)}</p>${request.michelin ? '' : suggestions()}`; return; }
      pending.innerHTML = `<p class="hint">${esc(t.aiFail)}</p>${basic}`;
    }
  }
  // One stop of a plan, ready to show here and in "Your day plan".
  function stopView({ slot, topic, result: r }) {
    if (r.kind === 'michelin') return { slot, icon: '🍽️', title: r.pick.name, label: `${t.award[r.pick.award]} · ${areaName(r.pick.city, lang)} · ${t.foodKind[r.pick.food[0]]}`,
      maps: directionsTo(r.pick.name + ', ' + areaName(r.pick.city, 'en') + ', Taiwan'), more: r.pick.url };
    if (r.kind === 'restaurant') {
      const [, zh, city, town, lat, lon, , , , romanized, photo] = r.row, k = foodKindOf(r.row);
      return { slot, icon: '🍽️', title: lang === 'zh' ? zh : romanized || zh, zh: lang === 'zh' ? '' : zh,
        label: `${k ? t.foodKind[k] + ' · ' : ''}${lang === 'zh' ? city + town : areaName(city, lang)}`, photo, maps: directions(lat, lon) };
    }
    const n = displayName(r, topic, lang), [lat, lon] = r.kind === 'pick' ? [r.pick.lat, r.pick.lon] : [r.row[4], r.row[5]];
    return { slot, icon: TOPICS[topic].icon, title: n.title, zh: n.zh || '', label: n.area || t.one[topic], photo: r.kind === 'pick' ? r.pick.photo : null, maps: directions(lat, lon) };
  }
  async function answerPlan(request, ctx, pending, message) {
    let rows, restaurants = { rows: [] }, michelin = { picks: [] };
    try {
      // The saved place lists are large, and on a first visit they come from a server that
      // may still be waking. Bounded, so a slow load reports itself instead of hanging.
      [rows, restaurants, michelin] = await withinTime(Promise.all([ctx.rows.then(d => d.rows), request.order.includes('food') ? loadRestaurants() : restaurants, request.order.includes('food') ? loadMichelin() : michelin]));
    } catch (error) { pending.innerHTML = error?.message === 'slow' ? retryCard(t.slow, message) : `<p>${esc(t.none)}</p>`; return; }
    const built = buildChatPlan({ rows, picks: ctx.picks, restaurants: restaurants.rows, michelin: michelin.picks, request, from: ctx.from });
    const stops = built.map(stopView);
    if (!stops.length) { pending.innerHTML = `<p>${esc(t.planNone)}</p>${suggestions()}`; return; }
    const tips = tipsFor(request, ctx.day, lang);
    // Honest notes: a food kind we could not find, a cuisine we have no list for, and rain on an outdoor plan.
    const notes = [];
    const missed = built.find(s => s.fallback);
    if (missed) notes.push(t.foodFallback(t.foodKind[request.foodKinds[0]]));
    if (request.unknownFood && request.order.includes('food')) notes.push(t.unknownFood(request.unknownFood));
    const wet = ctx.day && (ctx.day.rain >= 60 || [95, 96, 99].includes(ctx.day.code));
    const warning = wet && built.some(s => OUTDOOR_TOPICS.has(s.topic)) ? t.rainPlan(ctx.day.rain) : '';
    const list = `<ol class="chat-results chat-plan">${stops.map(s => `<li><small class="slot">${esc(t.slot[s.slot])}</small><strong>${s.icon} ${esc(s.title)}</strong>
        ${s.zh ? `<small class="zh-name" lang="zh-Hant">${esc(s.zh)}</small>` : ''}<small>${esc(s.label)}</small>
        <span class="inline">${s.more ? `<a href="${esc(s.more)}" target="_blank" rel="noopener noreferrer">MICHELIN ↗</a> ` : ''}<a href="${esc(s.maps)}" target="_blank" rel="noopener noreferrer">${esc(t.maps)} ↗</a></span></li>`).join('')}</ol>`;
    const extras = `${warning ? `<p class="plan-warning">${esc(warning)}</p>` : ''}${notes.map(x => `<p class="hint">${esc(x)}</p>`).join('')}`;
    const after = `${tips.length ? `<ul class="chat-tips">${tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${warning ? `<div class="chat-examples"><button type="button" class="chip" data-ask="${esc(TOPICS.indoor.icon + ' ' + t.what.indoor)}">${TOPICS.indoor.icon} ${esc(t.what.indoor)}</button></div>` : ''}
      ${ctx.showPlan ? `<p><button type="button" class="btn see-plan">${esc(t.planSee)}</button></p>` : ''}`;
    const show = (lead, publish = false) => {
      pending.innerHTML = `${lead}${extras}${stops.length < Math.min(request.order.length, 3) ? `<p class="hint">${esc(t.planPart)}</p>` : ''}${list}${after}`;
      if (ctx.showPlan) {
        if (publish) ctx.showPlan(stops, message, [warning, ...notes].filter(Boolean));
        // Guarded: this runs again when the AI reply replaces the card, and a missing
        // button threw straight out of answer(), which left the typing dots up for good.
        const see = pending.querySelector('.see-plan');
        if (see) see.onclick = () => document.querySelector('.plan-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    show(`<p>${esc(t.planMade)}</p>`, true);
    if (brain === 'basic') return;
    // AI mode: the model writes the plan in words; the stops, times and links stay exactly as found.
    try {
      const en = chatText('en'), day = ctx.day;
      const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: deadline(),
        body: JSON.stringify({ mode: 'plan', provider: brain, userId, language: lang === 'zh' ? '繁體中文' : lang === 'vi' ? 'Tiếng Việt' : 'English', text: message,
          stops: built.map((s, i) => ({ time: t.slot[s.slot] + ' ' + { morning: '09:00', afternoon: '13:30', evening: '18:00' }[s.slot],
            name: stops[i].title + (stops[i].zh && stops[i].zh !== stops[i].title ? ' (' + stops[i].zh + ')' : ''), type: s.result.kind === 'michelin' ? en.award[s.result.pick.award] : en.one[s.topic],
            area: s.result.kind === 'michelin' ? areaName(s.result.pick.city, 'en') : s.result.row ? areaName(s.result.row[2], 'en') : '' })),
          weather: day ? `rain chance ${day.rain}%, ${Math.round(day.min)} to ${Math.round(day.max)} °C` : 'unknown',
          tips: [warning, ...notes, ...tips].filter(Boolean).slice(0, 6) }) });
      if (!response.ok) throw Error();
      const data = await response.json();
      show(`<p>${esc(data.text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n+/g, '<br>')}</p><small class="hint">AI · ${esc(data.provider)}</small>`);
    } catch {
      if (!abort.signal.aborted) show(`<p class="hint">${esc(t.aiFail)}</p><p>${esc(t.planMade)}</p>`);
    }
  }
  // A follow-up about the safety steps already on the page: the server's chat mode takes the
  // original report and grounds the reply in the same reviewed guidance the steps came from.
  async function answerGrounded(report, question, pending) {
    if (brain === 'basic') { pending.innerHTML = `<p>${esc(t.savedOnly)}</p>`; return; }
    try {
      const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: deadline(),
        body: JSON.stringify({ mode: 'chat', provider: brain, language: lang === 'zh' ? '繁體中文' : lang === 'vi' ? 'Tiếng Việt' : 'English',
          report: String(report).slice(0, 2000), reportLanguage: /[\u4e00-\u9fff]/.test(report) ? 'zh' : 'en', question }) });
      if (!response.ok) throw Error();
      const data = await response.json();
      if (!data.text || !data.text.trim()) throw Error();
      pending.innerHTML = `<p>${formatReply(data.text)}</p><small class="hint">AI · ${esc(data.provider || brain)}</small>`;
    } catch {
      if (abort.signal.aborted) return;
      pending.innerHTML = `<p>${esc(t.savedOnly)}</p>`;
    }
  }
  async function answerMood(mood, message, pending) {
    const mh = t.mentalHealth?.[mood] || COPY.en.mentalHealth[mood];
    let contact;
    if (mood === 'panic') {
      try { contact = localStorage.getItem('sr-urgent-contact')?.replace(/[\s()-]/g, ''); } catch {}
    }
    const trusted = contact && /^\+?\d{7,15}$/.test(contact)
      ? `<a class="btn" href="tel:${contact}">Call trusted contact</a>` : '';
    const actions = mood === 'crisis'
      ? '<p class="inline"><a class="btn help-btn" href="tel:119">Call 119</a><a class="btn" href="tel:1925">Call 1925</a></p>'
      : `<p class="inline">${trusted}<a class="btn" href="#connect">${esc(t.tellSomeone)}</a><a class="btn" href="#guide">${esc(t.helpBtn)}</a></p>`;
    // Labelled from the start: these steps are saved guidance, and if no provider answers
    // they stay on screen. Unlabelled, the person could not tell that nothing was asked.
    pending.innerHTML = `<p><strong>${esc(mh.lead)}</strong></p><ul class="chat-tips">${mh.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ul><small class="hint">${esc(t.savedTag)}</small>${actions}`;
    if (mood === 'crisis') awaitingCrisisCheck = true;
    if (brain === 'basic' || mood === 'crisis') return;
    try {
      const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: deadline(),
        body: JSON.stringify({ mode: 'mental_health', provider: brain, mood, language, text: message }) });
      if (!response.ok) return;
      const data = await response.json();
      if (data.text) pending.innerHTML = `<p>${formatReply(data.text)}</p><small class="hint">AI · ${esc(data.provider)}</small>${actions}`;
    } catch {}
  }
  async function answer(message) {
    add('me', `<p>${esc(message)}</p>`);
    const request = understand(message);
    const crisisFollowup = awaitingCrisisCheck && /^(?:yes|yeah|i am|no|nope|not sure)[.!]?$/i.test(message.trim());
    awaitingCrisisCheck = false;
    if (crisisFollowup) {
      if (/^(?:no|nope)\b/i.test(message.trim()) && !/^not sure/i.test(message.trim())) {
        add('bot', '<p>Thank you for telling me. Would you be able to call someone you trust and ask them to stay with you or check in? You can also call Taiwan’s 24-hour support line at <a href="tel:1925">1925</a>.</p>');
      } else {
        add('bot urgent', '<p>Call <a href="tel:119">119</a> now if you’re in Taiwan. If you can, ask someone nearby to call or stay with you while help is on the way.</p>');
      }
      return;
    }
    const followOrigin = lastTransit && message.match(/^from\s+(.+?)[?.!]*$/i);
    if (followOrigin && !request.danger && !request.personal && !request.mood) {
      request.transit = { origin: followOrigin[1], destination: lastTransit.destination };
      message = `${lastTransit.message} From ${followOrigin[1]}`.slice(0, 500);
    }
    lastTransit = null;
    // Danger: say so, keep the call buttons here, and switch to the "I need help" page with the message already read.
    const switchToHelp = (kind, lead) => {
      handOff(kind, message);
      const card = add('bot urgent', `<p><strong>${esc(lead)}</strong></p><p class="switching">🆘 ${esc(t.switching)}</p>
        <p class="inline"><a class="btn help-btn" href="tel:${kind === 'personal' ? 110 : 119}">📞 ${esc(kind === 'personal' ? t.call110 : t.call)}</a><a class="btn" href="#guide">${esc(t.helpBtn)} →</a></p>`);
      if (location.hash === '#guide') window.dispatchEvent(new Event('sr-guide-handoff'));
      else location.hash = '#guide';
    };
    const personalCard = () => switchToHelp('personal', t.personal);
    const dangerCard = () => switchToHelp('danger', t.danger);
    // An answer to the urgency question. Only a short yes/no is read as an answer, so a
    // fresh description is treated as a new situation rather than swallowed as a reply.
    const urgency = awaitingUrgency;
    awaitingUrgency = null;
    if (urgency && URGENCY_ANSWER.test(message.trim())) {
      if (URGENCY_NO.test(message.trim())) {
        add('bot', `<p>${esc(t.urgencyNo)}</p>`);
        return answerMood(urgency.mood, urgency.message, add('bot', `<div class="chat-thinking" aria-label="${esc(t.thinking)}"><span></span><span></span><span></span></div>`));
      }
      // Danger established: hand the original report over, not the word "yes".
      message = urgency.message;
      return switchToHelp('danger', t.danger);
    }
    if (request.personal) { personalCard(); return; }
    // Unclear urgency: fear or a plea for help with NO hazard identified by the reviewed
    // rules - "I'm scared, please help". Ask one short question and stop; no coping
    // checklist yet, and both call options stay on screen. This runs before the danger
    // branch because such wording is currently classified as danger on its own, which
    // sends someone to the emergency page without anyone knowing what is happening. Any
    // message that does name a hazard skips this entirely and escalates as before.
    if (request.mood !== 'crisis' && !request.hazards && !request.topics.length && UNCLEAR_URGENCY.test(message)) {
      awaitingUrgency = { message, mood: request.mood || 'anxiety' };
      add('bot', `<p><strong>${esc(t.urgencyAsk)}</strong></p>
        <p class="inline"><a class="btn help-btn" href="tel:119">${esc(t.call)}</a><a class="btn" href="tel:110">${esc(t.call110)}</a></p>`);
      return;
    }
    if (request.danger) { dangerCard(); return; }
    const pending = add('bot', `<div class="chat-thinking" aria-label="${esc(t.thinking)}"><span></span><span></span><span></span></div>`);
    livePending = pending;
    // On the help page the context carries the report the person already filed, so a
    // question here is about those safety steps, not about places to visit. Runs after the
    // crisis, personal-safety, danger and urgency checks above, never instead of them.
    let grounding = null;
    try { grounding = (await getContext())?.report; } catch {}
    if (typeof grounding === 'string' && grounding.trim()) return answerGrounded(grounding, message, pending);
    if (request.transit) return answerTransit(request, pending, message);
    if (request.mood && !request.weather && (request.mood === 'crisis' || !request.topics.length)) return answerMood(request.mood, message, pending);
    if (request.weather) {
      let context;
      try { context = await getContext(); } catch {}
      return answerWeather(request, context || {}, pending);
    }
    if (request.outsideList && !request.topics.length && lastRequest) {
      Object.assign(request, {
        topics: [...lastRequest.topics], foodKinds: [...lastRequest.foodKinds], excludedFoodKinds: [...lastRequest.excludedFoodKinds],
        place: request.place || lastRequest.place, center: request.center || lastRequest.center,
        michelin: request.michelin || lastRequest.michelin, starred: request.starred || lastRequest.starred,
        unknownFood: request.unknownFood || lastRequest.unknownFood
      });
      message = lastRequest.message;
    }
    if (request.mood && !request.topics.length) return answerMood(request.mood, message, pending);
    if (!request.topics.length && brain !== 'basic') {
      // The rules did not understand: ask the AI to read the message (safety, mental health, general reply, or activity).
      try {
        const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: deadline(),
          body: JSON.stringify({ mode: 'understand', provider: brain, userId, language, text: message }) });
        if (!response.ok) throw Error();
        const ai = (await response.json()).understanding;
        if (ai.safety === 'personal') { pending.remove(); personalCard(); return; }
        if (ai.safety === 'emergency') { pending.remove(); dangerCard(); return; }
        if (ai.mood && ai.mood !== 'none' && !ai.topics.length) return answerMood(ai.mood, message, pending);
        request.topics = ai.topics;
        if (ai.place && !request.place) { const known = PLACES.find(([zh]) => zh === ai.place); request.place = ai.place; request.center = known?.[2] || null; }
        if (!request.topics.length) {
          let replyText = ai.reply;
          if (!replyText) {
            const genRes = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: deadline(),
              body: JSON.stringify({ mode: 'general', provider: brain, userId, language: lang === 'zh' ? '繁體中文' : lang === 'vi' ? 'Tiếng Việt' : 'English', text: message }) });
            if (genRes.ok) replyText = (await genRes.json()).text;
          }
          pending.innerHTML = `<p>${esc(replyText || t.unknown).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n+/g, '<br>')}</p>${suggestions()}`;
          return;
        }
      } catch {
        if (abort.signal.aborted) return;
        pending.innerHTML = `<p class="hint">${esc(t.aiFail)}</p><p>${esc(t.unknown)}</p>${suggestions()}`; return;
      }
    }
    if (!request.topics.length) { pending.innerHTML = `<p>${esc(t.unknown)}</p>${suggestions()}`; return; }
    lastRequest = { ...request, message };
    let ctx;
    try { ctx = await getContext(); } catch { pending.textContent = t.none; return; }
    if (request.plan) return answerPlan(request, ctx, pending, message);
    if (request.topics.includes('food') && !request.topics.includes('nightmarket')) return answerFood(request, ctx, pending, message);
    let rows;
    try { rows = (await ctx.rows).rows; } catch { pending.innerHTML = `<p>${esc(t.none)}</p>`; return; }
    const results = recommend({ rows, picks: ctx.picks, request, from: ctx.from });
    const main = request.topics.find(x => x !== 'indoor') || 'indoor';
    const where = request.place ? t.inPlace(areaName(request.place, lang)) : ctx.located ? t.near : t.around(ctx.cityName);
    const tips = tipsFor(request, ctx.day, lang);
    const wantOutside = brain === 'groq' && (request.outsideList || !results.length);
    if (!results.length && !wantOutside) { pending.innerHTML = `<p>${esc(t.none)}</p>`; return; }
    const cards = results.length ? `<ul class="chat-results">${results.map(r => {
      const n = displayName(r, main, lang);
      const [lat, lon] = r.kind === 'pick' ? [r.pick.lat, r.pick.lon] : [r.row[4], r.row[5]];
      return `<li><strong lang="${n.translated ? lang : 'zh-Hant'}">${esc(n.title)}</strong>
        ${n.zh ? `<small class="zh-name" lang="zh-Hant" title="${esc(t.showLocals)}">${esc(n.zh)}</small>` : ''}
        <small>${n.area ? esc(n.area) + ' · ' : ''}${esc(t.distance(r.km))}</small>
        <a href="${directions(lat, lon)}" target="_blank" rel="noopener noreferrer">${esc(t.maps)} ↗</a></li>`;
    }).join('')}</ul>` : '';
    const basic = `<p>${esc(t.found(TOPICS[main].icon, t.what[main], where))}</p>${cards}${tips.length ? `<ul class="chat-tips">${tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
    if (brain === 'basic') { pending.innerHTML = basic; return; }
    try {
      const response = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: deadline(),
        body: JSON.stringify({ mode: 'concierge', allowOutside: wantOutside, area: request.place ? areaName(request.place, 'en') : ctx.cityName, provider: brain, userId, language: lang === 'zh' ? '繁體中文' : lang === 'vi' ? 'Tiếng Việt' : 'English', text: message,
          places: results.map(r => ({ name: r.kind === 'pick' ? r.pick.name[0] + ' (' + r.pick.name[1] + ')' : r.row[10] || r.row[11] ? (r.row[10] || r.row[11]) + ' (' + r.name + ')' : r.name,
            type: chatText('en').one[r.topic || main], area: r.kind === 'pick' ? '' : r.row[2] + r.row[3], km: Math.round(r.km) })),
          tips }) });
      if (!response.ok) throw Error();
      const data = await response.json();
      pending.innerHTML = `${wantOutside ? cards : ''}<p>${formatReply(data.text)}</p>${wantOutside ? `<ul>${sourceLinks(data.sources)}</ul>` : cards}<small class="hint">AI · ${esc(data.provider)}</small>`;
    } catch {
      if (abort.signal.aborted) return;
      if (!results.length) { pending.innerHTML = `<p class="hint">${esc(t.aiFail)}</p><p>${esc(t.none)}</p>`; return; }
      pending.innerHTML = `<p class="hint">${esc(t.aiFail)}</p>${basic}`;
    }
  }
  host.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip || !host.contains(chip)) return;
    ask(chip.dataset.ask || chip.textContent.trim());
  });
  // Voice: uses Groq Whisper (/api/transcribe) when Groq or MediaRecorder is active, or browser SpeechRecognition.
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canRecord = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  if (Recognition || canRecord) {
    const mic = $('#chat-mic');
    let listening = null, recorder = null, stream = null;
    mic.hidden = false;
    const stopRec = () => {
      if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch {} }
      stream?.getTracks().forEach(tr => tr.stop());
      stream = null; recorder = null;
    };
    const resetMic = () => { mic.classList.remove('listening'); mic.textContent = '🎤'; if ($('#chat-note').textContent === t.listening) note(); };
    mic.onclick = async () => {
      if (listening) { try { listening.stop(); } catch {} return; }
      if (recorder) { stopRec(); return; }
      if (canRecord && !Recognition) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg', 'audio/mp4'].find(m => MediaRecorder.isTypeSupported?.(m)) || '';
          const rec = recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
          const chunks = [];
          rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
          rec.onstop = async () => {
            stream?.getTracks().forEach(tr => tr.stop());
            stream = null; recorder = null;
            const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
            resetMic();
            if (!blob.size || abort.signal.aborted) return;
            try {
              $('#chat-note').textContent = t.thinking;
              const res = await fetch('/api/transcribe', {
                method: 'POST',
                headers: { 'Content-Type': (blob.type || 'audio/webm').split(';')[0], 'x-speech-lang': 'en' },
                body: blob,
                signal: deadline(30000)
              });
              note();
              if (!res.ok) throw Error();
              const data = await res.json();
              // Into the box, not into the conversation: sending stays the person's act.
              if (data.text) {
                const input = $('#chat-input');
                const spoken = String(data.text).trim().slice(0, 500);
                input.value = input.value.trim() ? input.value.trim() + ' ' + spoken : spoken;
                input.focus();
              }
            } catch { if (!abort.signal.aborted) $('#chat-note').textContent = t.micFail; }
          };
          abort.signal.addEventListener('abort', stopRec, { once: true });
          mic.classList.add('listening'); mic.textContent = '⏹'; $('#chat-note').textContent = t.listening;
          rec.start();
        } catch (err) {
          stopRec(); resetMic();
          $('#chat-note').textContent = err?.name === 'NotAllowedError' ? t.micBlocked : t.micFail;
        }
        return;
      }
      try {
        const recognition = listening = new Recognition();
        recognition.lang = 'en-US';
        // Interim results put the words in the box while they are still being spoken, and
        // continuous keeps the session open across the pauses inside a sentence.
        recognition.interimResults = true;
        recognition.continuous = true;
        const input = $('#chat-input');
        const baseline = input.value;
        let settled = '';
        mic.classList.add('listening'); mic.textContent = '⏹'; $('#chat-note').textContent = t.listening;
        const write = words => {
          const space = baseline.trim() ? ' ' : '';
          input.value = (words ? baseline.trimEnd() + space + words : baseline).slice(0, 500);
        };
        recognition.onresult = event => {
          // Rebuilt from the whole session each time: interim text is provisional and is
          // replaced, so appending every event would stutter the same words into the box.
          let finals = '', interim = '';
          for (const result of event.results) {
            if (result.isFinal) finals += result[0].transcript; else interim += result[0].transcript;
          }
          settled = finals;
          write((finals + interim).trim());
        };
        recognition.onerror = event => { $('#chat-note').textContent = event.error === 'not-allowed' ? t.micBlocked : t.micFail; };
        recognition.onend = () => {
          if (listening === recognition) listening = null;
          // Provisional words that never firmed up must not be left as if they had.
          write(settled.trim());
          if (input.value.trim()) input.focus();
          resetMic();
        };
        abort.signal.addEventListener('abort', () => { try { recognition.abort(); } catch {} });
        recognition.start();
      } catch { listening = null; $('#chat-note').textContent = t.micFail; }
    };
  }
  // One question at a time, and every question ends in something the person can read.
  // Before this, a throw inside answer() rejected into nothing and left the typing dots up
  // for good, and nothing stopped a second question from starting beside the first: two
  // sets of dots, two replies racing, and shared follow-up state corrupted between them.
  async function ask(message) {
    if (busy || !message) return;
    busy = true;
    setAsking(true);
    try {
      await answer(message);
    } catch (error) {
      // Reaching here is a defect, not a provider outage: record it, or the retry card
      // becomes the same silent dead end the typing dots were.
      console.error('captain-chat: answer failed', error);
      if (!abort.signal.aborted && livePending?.querySelector('.chat-thinking')) {
        livePending.innerHTML = retryCard(error?.name === 'TimeoutError' || error?.message === 'slow' ? t.slow : t.aiFail, message);
      }
    } finally {
      // Whatever happened, the dots never outlive the attempt.
      if (livePending?.querySelector('.chat-thinking')) livePending.innerHTML = retryCard(t.slow, message);
      livePending = null;
      busy = false;
      setAsking(false);
    }
  }
  function setAsking(on) {
    for (const node of host.querySelectorAll('.chat-send, .chat-mic')) node.disabled = on;
    host.querySelectorAll('.chat-chips .chip').forEach(chip => { chip.disabled = on; });
  }
  $('#chat-form').onsubmit = e => {
    e.preventDefault();
    const input = $('#chat-input'), message = input.value.trim();
    if (!message) return;
    input.value = ''; ask(message);
  };
  return () => abort.abort();
}
