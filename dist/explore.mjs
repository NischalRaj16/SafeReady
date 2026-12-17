// "I feel good" branch: Captain Cat's weather summary, places to visit and a day plan.
// Exact coordinates never leave the device: the weather service only receives the chosen city's centre.
import { distanceKm } from './geo.mjs';
import { mountChat, guessType, areaName, recommendFood, loadRestaurants, loadMichelin, foodKindOf, chatText } from './captain-chat.mjs';
import { transportCard } from './transport.mjs';

// Cards with photos: Captain Cat's recommendations and places to eat near the chosen point.
const REC = {
  en: { title: '🐱 Captain Cat recommends', near: 'Nearest to you first.', around: c => `Around ${c}.`, guide: y => `📘 Taiwan Tourism Guide ${y}`,
    from: (src, url) => `Based on the ${src}: place names only. Introductions are written by SafeReady from official open data; photos and opening status come from the Taiwan Tourism Administration (Open Government Data License v1.0).`,
    food: '🍜 Places to eat nearby', foodNote: 'MICHELIN places: names and links from the MICHELIN Guide (no photos are copied; open the links to see them). Other restaurants and photos: Taiwan Tourism Administration open data.',
    photos: '📷 Photos on Google Maps', foodNone: 'No places to eat found near here yet.', closedSkip: 'Closed places are left out.' },
  vi: { title: '🐱 Captain Cat gợi ý', near: 'Gần bạn nhất trước.', around: c => `Quanh ${c}.`, guide: y => `📘 Cẩm nang Du lịch Đài Loan ${y}`,
    from: (src, url) => `Dựa trên ${src}: chỉ lấy tên địa điểm. Câu giới thiệu do SafeReady viết từ dữ liệu mở chính thức; ảnh và tình trạng hoạt động từ Cơ quan Du lịch Đài Loan (giấy phép Open Government Data v1.0).`,
    food: '🍜 Quán ăn gợi ý quanh đây', foodNote: 'Quán MICHELIN: tên và link từ MICHELIN Guide (không sao chép ảnh; bấm link để xem). Quán khác và ảnh: dữ liệu mở của Cơ quan Du lịch Đài Loan.',
    photos: '📷 Ảnh trên Google Maps', foodNone: 'Chưa tìm thấy quán ăn quanh đây.', closedSkip: 'Đã bỏ các điểm đang đóng cửa.' },
  zh: { title: '🐱 船長貓推薦', near: '依距離你的位置排序。', around: c => `${c}一帶。`, guide: y => `📘 台灣觀光指南 ${y}`,
    from: (src, url) => `參考《${src}》：僅採用地點名稱。介紹由 SafeReady 依官方開放資料撰寫；照片與營運狀態來自交通部觀光署（政府資料開放授權條款第1版）。`,
    food: '🍜 附近美食', foodNote: '米其林餐廳：名稱與連結來自米其林指南（未轉載照片，請開連結查看）。其他餐廳與照片：交通部觀光署開放資料。',
    photos: '📷 Google 地圖照片', foodNone: '附近暫時找不到餐廳。', closedSkip: '已略過暫停營運的地點。' }
};
const recText = lang => REC[lang] || REC.en;
const FOOD_ICON = { vegetarian: '🥗', seafood: '🦐', hotpot: '🍲', beefnoodle: '🍜', noodles: '🍜', dumplings: '🥟', cafe: '☕', dessert: '🍧', snacks: '🍢',
  japanese: '🍣', korean: '🥘', southeast: '🍛', bbq: '🍖', breakfast: '🥪', hakka: '🍚', taiwanese: '🍱', chinese: '🥢', international: '🍝' };

// Captain Cat's picks nearest a point: open places only, within reach, nearest first (pure; tested).
export function recommendedNear(places, from, { filter = 'all', limit = 8, maxKm = 60 } = {}) {
  const open = places.filter(p => (!p.verified || p.verified.status === 1) &&
    (filter === 'all' || p.kind === filter || (filter === 'indoor' && p.kind === 'mixed')))
    .map(place => ({ place, km: distanceKm(from.lat, from.lon, place.lat, place.lon) })).sort((a, b) => a.km - b.km);
  const near = open.filter(x => x.km <= maxKm);
  return (near.length >= 4 ? near : open.slice(0, 4)).slice(0, limit);
}
const kmText = km => km < 1 ? '<1 km' : Math.round(km) + ' km';
const photoBox = (url, fallback) => url
  ? `<div class="photo"><img src="${esc(url)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback="${esc(fallback)}"></div>`
  : `<div class="photo nophoto" aria-hidden="true">${fallback}</div>`;
const normName = s => String(s || '').trim().toLowerCase().replace(/台/g, '臺');
const coordsFromMaps = url => {
  const m = String(url || '').match(/[?&]query=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};
// Resolve a photo URL for a Captain Cat day-plan stop from matching picks or official rows.
export function matchStopPhoto(stop, { picks = [], officialRows = [], restaurantRows = [] } = {}) {
  if (!stop) return null;
  if (stop.photo) return stop.photo;
  const zh = normName(stop.zh), title = normName(stop.title), coords = coordsFromMaps(stop.maps);
  const near = (aLat, aLon) => coords && Math.abs(aLat - coords[0]) < 0.002 && Math.abs(aLon - coords[1]) < 0.002;
  const pickMatch = picks.find(p => p.photo && (
    (zh && (normName(p.name?.[1]) === zh || normName(p.verified?.name) === zh)) ||
    (title && (normName(p.name?.[0]) === title || normName(p.name?.[1]) === title || normName(p.verified?.name) === title)) ||
    near(p.lat, p.lon)
  ));
  if (pickMatch) return pickMatch.photo;
  if (officialRows.length) {
    const off = officialRows.find(r =>
      (zh && normName(r[1]) === zh) ||
      (title && (normName(r[10]) === title || normName(r[11]) === title || normName(r[1]) === title)) ||
      (coords && Math.abs(r[4] - coords[0]) < 0.001 && Math.abs(r[5] - coords[1]) < 0.001)
    );
    if (off) {
      const viaOfficial = picks.find(p => p.photo && (p.official === off[0] || normName(p.verified?.name) === normName(off[1])));
      if (viaOfficial) return viaOfficial.photo;
    }
  }
  if (restaurantRows.length) {
    const rest = restaurantRows.find(r => r[10] && (
      (zh && normName(r[1]) === zh) ||
      (title && (normName(r[9]) === title || normName(r[1]) === title)) ||
      (coords && Math.abs(r[4] - coords[0]) < 0.001 && Math.abs(r[5] - coords[1]) < 0.001)
    ));
    if (rest) return rest[10];
  }
  return null;
}
// A photo link can break; show the icon instead of a broken image.
function guardPhotos(root) {
  root.querySelectorAll('.photo img').forEach(img => img.addEventListener('error', () => {
    const box = img.parentElement; box.classList.add('nophoto'); box.textContent = img.dataset.fallback || '📍';
  }, { once: true }));
}

const T = {
  en: {
    hi: 'Great to hear you feel good!', city: 'City', locate: 'Use my location', locating: 'Finding the nearest city…',
    nearest: (c, km) => `Nearest city with picks: ${c} (about ${km} km).`, locateFail: 'Location unavailable. Choose a city instead.',
    privacy: 'Your exact location stays on this device. The weather service only receives the city centre.',
    days: ['Today', 'Tomorrow', 'Day after'], weather: 'Weather', loading: 'Checking the sky…',
    offline: 'Weather is unavailable right now (offline or service busy). Places and plans still work, without weather.',
    feels: 'Feels like', rain: 'Rain chance', uv: 'UV index', wind: 'Wind', tips: 'Captain Cat’s tips', plan: 'Your day plan',
    half: 'Half day', full: 'Full day', places: 'Places in', all: 'All', indoor: 'Indoor', outdoor: 'Outdoor', mixed: 'Indoor & outdoor',
    slot: { morning: 'Morning · 09:00', afternoon: 'Afternoon · 13:30', evening: 'Evening · 18:00' },
    reason: { rain: 'Indoors, so the rain won’t spoil it.', early: 'Outdoors, so go early before the heat.', heat: 'Cool indoor break in the hottest hours.',
      nice: 'Nice weather for being outside.', evening: 'Best after sunset.', plain: 'A good stop for this time of day.' },
    hours: h => `about ${h} h`, open: 'Open in Maps', none: 'No matching places for this filter.',
    head: { storm: 'Thunderstorms are expected. Let’s keep it indoors and stay away from trails, rivers and beaches.',
      wet: 'Rainy day ahead, so I picked indoor spots for you.', hot: 'It’s a hot one! Outdoor fun in the morning, cool indoor spots at midday.',
      showers: 'A few showers are possible. Pack an umbrella just in case.', windy: 'It’s windy. Skip exposed coasts and mountain ridges.',
      fog: 'Foggy at times. Take care on mountain roads.', nice: 'Lovely weather for exploring! Here’s a plan.', none: 'I can’t see the sky right now, but here’s a plan anyway.' },
    tip: { umbrella: 'Bring an umbrella. Stairs and trails get slippery.', storm: 'Avoid trails, riversides and beaches until the storm passes. Check official warnings.',
      water: 'Drink water often and rest in the shade between 11:00 and 15:00.', uv: 'UV is very high. Wear a hat and sunscreen.',
      cool: 'It’s cool. A light jacket helps, especially in the mountains.', wind: 'Strong wind: be careful at coasts, ferries and high viewpoints.',
      fog: 'Fog can reduce visibility on mountain roads.', easy: 'Keep your phone charged and tell someone your plan if you go hiking.' },
    always: 'Feeling unwell or something happens?', help: 'I need help', updates: 'Official updates', sources: 'Weather: Open-Meteo (open-meteo.com, CC BY 4.0).'
  },
  zh: {
    hi: '很高興你今天感覺不錯！', city: '城市', locate: '使用我的位置', locating: '正在尋找最近的城市…',
    nearest: (c, km) => `最近的推薦城市：${c}（約 ${km} 公里）。`, locateFail: '無法取得位置，請手動選擇城市。',
    privacy: '你的精確位置只留在此裝置，天氣服務只會收到城市中心座標。',
    days: ['今天', '明天', '後天'], weather: '天氣', loading: '正在查看天空…',
    offline: '目前無法取得天氣（離線或服務忙碌）。景點與行程仍可使用，但不含天氣。',
    feels: '體感', rain: '降雨機率', uv: '紫外線', wind: '風速', tips: '船長貓的提醒', plan: '你的行程',
    half: '半天', full: '一整天', places: '景點：', all: '全部', indoor: '室內', outdoor: '戶外', mixed: '室內外',
    slot: { morning: '上午 · 09:00', afternoon: '下午 · 13:30', evening: '晚上 · 18:00' },
    reason: { rain: '室內景點，不怕下雨。', early: '戶外景點，趁早避開炎熱。', heat: '最熱的時段到室內避暑。', nice: '天氣好，適合戶外。', evening: '日落後最好玩。', plain: '這個時段的好去處。' },
    hours: h => `約 ${h} 小時`, open: '在地圖開啟', none: '沒有符合的景點。',
    head: { storm: '預計有雷雨。今天待在室內，遠離步道、河邊與海邊。', wet: '今天會下雨，我幫你挑了室內景點。', hot: '今天很熱！上午到戶外，中午到室內避暑。',
      showers: '可能有陣雨，記得帶傘。', windy: '今天風大，避開海岸與山稜。', fog: '有時起霧，山路請小心。', nice: '天氣很適合出遊！這是你的行程。', none: '我現在看不到天氣，但還是幫你排了行程。' },
    tip: { umbrella: '記得帶傘，階梯與步道容易濕滑。', storm: '雷雨期間避免步道、河邊與海邊，並留意官方警特報。', water: '多喝水，11:00–15:00 盡量待在陰涼處。',
      uv: '紫外線很強，請戴帽子並擦防曬。', cool: '天氣涼，帶件薄外套，山區更冷。', wind: '風大時，海邊、渡輪與高處觀景台要小心。', fog: '山路可能起霧、視線不佳。', easy: '手機保持有電；登山前告訴別人你的行程。' },
    always: '身體不舒服或發生狀況？', help: '我需要協助', updates: '官方資訊', sources: '天氣：Open-Meteo（open-meteo.com，CC BY 4.0）。'
  }
};
T.vi = { ...T.en,
  hi: 'Thật vui khi bạn thấy ổn!', city: 'Thành phố', locate: 'Dùng vị trí của tôi', locating: 'Đang tìm thành phố gần nhất…',
  nearest: (c, km) => `Thành phố gần nhất có gợi ý: ${c} (khoảng ${km} km).`, locateFail: 'Không lấy được vị trí. Hãy chọn thành phố.',
  privacy: 'Vị trí chính xác chỉ ở trên thiết bị. Dịch vụ thời tiết chỉ nhận tọa độ trung tâm thành phố.',
  days: ['Hôm nay', 'Ngày mai', 'Ngày kia'], weather: 'Thời tiết', loading: 'Đang xem bầu trời…',
  offline: 'Chưa lấy được thời tiết (ngoại tuyến hoặc dịch vụ bận). Địa điểm và lịch trình vẫn dùng được, nhưng không tính thời tiết.',
  feels: 'Cảm giác', rain: 'Khả năng mưa', uv: 'Chỉ số UV', wind: 'Gió', tips: 'Lời khuyên của Captain Cat', plan: 'Lịch trình của bạn',
  half: 'Nửa ngày', full: 'Cả ngày', places: 'Địa điểm ở', all: 'Tất cả', indoor: 'Trong nhà', outdoor: 'Ngoài trời', mixed: 'Trong & ngoài',
  slot: { morning: 'Buổi sáng · 09:00', afternoon: 'Buổi chiều · 13:30', evening: 'Buổi tối · 18:00' },
  reason: { rain: 'Trong nhà nên không lo mưa.', early: 'Ngoài trời, nên đi sớm trước khi nắng gắt.', heat: 'Nghỉ mát trong nhà vào giờ nóng nhất.',
    nice: 'Thời tiết đẹp để ra ngoài.', evening: 'Đẹp nhất sau hoàng hôn.', plain: 'Điểm dừng hợp với khung giờ này.' },
  hours: h => `khoảng ${h} giờ`, open: 'Mở bản đồ', none: 'Không có địa điểm phù hợp.',
  head: { storm: 'Dự báo có dông. Hôm nay nên ở trong nhà, tránh đường mòn, sông và biển.', wet: 'Trời sẽ mưa, nên mình chọn các điểm trong nhà cho bạn.',
    hot: 'Hôm nay nóng! Đi ngoài trời buổi sáng, vào trong nhà buổi trưa.', showers: 'Có thể có mưa rào. Mang theo ô nhé.',
    windy: 'Trời nhiều gió. Tránh bờ biển trống và sườn núi cao.', fog: 'Có lúc sương mù. Cẩn thận đường núi.', nice: 'Thời tiết tuyệt để khám phá! Đây là lịch trình.', none: 'Mình chưa xem được thời tiết, nhưng vẫn có lịch trình cho bạn.' },
  tip: { umbrella: 'Mang ô. Cầu thang và đường mòn dễ trơn.', storm: 'Tránh đường mòn, bờ sông, bãi biển khi có dông. Theo dõi cảnh báo chính thức.',
    water: 'Uống nước thường xuyên, nghỉ trong bóng râm từ 11:00 đến 15:00.', uv: 'UV rất cao. Đội mũ và bôi kem chống nắng.',
    cool: 'Trời mát. Mang áo khoác mỏng, nhất là lên núi.', wind: 'Gió mạnh: cẩn thận ở biển, trên phà và điểm ngắm cảnh cao.',
    fog: 'Sương mù có thể làm giảm tầm nhìn trên đường núi.', easy: 'Giữ điện thoại đủ pin và báo cho người thân nếu bạn đi leo núi.' },
  always: 'Thấy không khỏe hoặc có chuyện xảy ra?', help: 'Tôi cần giúp đỡ', updates: 'Tin chính thức',
  sources: 'Thời tiết: Open-Meteo (open-meteo.com, CC BY 4.0).'
};

const sky = [
  [[0], '☀️', ['Clear sky', '晴朗', 'Trời quang']], [[1, 2], '⛅', ['Partly cloudy', '晴時多雲', 'Ít mây']], [[3], '☁️', ['Overcast', '陰天', 'Nhiều mây']],
  [[45, 48], '🌫️', ['Fog', '有霧', 'Sương mù']], [[51, 53, 55, 56, 57], '🌦️', ['Drizzle', '毛毛雨', 'Mưa phùn']],
  [[61, 63, 65, 66, 67], '🌧️', ['Rain', '下雨', 'Mưa']], [[71, 73, 75, 77, 85, 86], '❄️', ['Snow', '下雪', 'Tuyết']],
  [[80, 81, 82], '🌦️', ['Showers', '陣雨', 'Mưa rào']], [[95, 96, 99], '⛈️', ['Thunderstorm', '雷雨', 'Dông']]
];
const idx = lang => lang === 'zh' ? 1 : lang === 'vi' ? 2 : 0;
const pick = (list, lang) => list?.[idx(lang)] ?? list?.[0] ?? '';
const text = lang => T[lang] || T.en;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function describeSky(code, lang = 'en') {
  const row = sky.find(([codes]) => codes.includes(code));
  return row ? { emoji: row[1], label: pick(row[2], lang) } : { emoji: '🌡️', label: '' };
}

// Labels for the weather tiles. Wind uses the Beaufort scale and Chinese names used by Taiwan's CWA;
// UV bands follow Taiwan's 0–2 / 3–5 / 6–7 / 8–10 / 11+ levels; AQI bands follow the 0–500 AQI scale.
const M = {
  en: { lastHour: 'Rain · last hour', past24: 'Rain · past 24 h', next3: 'Rain · next 3 h', total: 'Expected rain', chance: 'Rain chance',
    wind: 'Wind', uv: 'UV', aqi: 'Air quality (AQI)', level: n => `Level ${n}`, gust: 'max',
    rainBand: ['Dry', 'Light', 'Moderate', 'Heavy rain', 'Extremely heavy'],
    beaufort: ['Calm', 'Light air', 'Light breeze', 'Gentle breeze', 'Moderate breeze', 'Fresh breeze', 'Strong breeze', 'Near gale', 'Gale', 'Strong gale', 'Storm', 'Violent storm', 'Hurricane'],
    uvBand: ['Low', 'Moderate', 'High', 'Very high', 'Extreme'], aqiBand: ['Good', 'Moderate', 'Sensitive groups', 'Unhealthy', 'Very unhealthy', 'Hazardous'],
    risk: 'Captain Cat is worried: conditions could be dangerous today.', riskWhy: { rain: 'heavy rain', wind: 'strong wind', storm: 'thunderstorms', air: 'unhealthy air' },
    riskDo: 'Check official warnings before going out. If you are already in trouble, tap “I need help”.', aqiNote: 'AQI is a model estimate (Open-Meteo), not a MOENV station reading.',
    aqiTip: 'Air quality is poor. Sensitive people should limit time outdoors or wear a mask.' },
  zh: { lastHour: '過去 1 小時雨量', past24: '過去 24 小時雨量', next3: '未來 3 小時雨量', total: '預估雨量', chance: '降雨機率',
    wind: '風力', uv: '紫外線', aqi: '空氣品質 (AQI)', level: n => `${n} 級`, gust: '最大',
    rainBand: ['無雨', '小雨', '中雨', '大雨', '豪雨'],
    beaufort: ['無風', '軟風', '輕風', '微風', '和風', '清風', '強風', '疾風', '大風', '烈風', '狂風', '暴風', '颶風'],
    uvBand: ['低量級', '中量級', '高量級', '過量級', '危險級'], aqiBand: ['良好', '普通', '對敏感族群不健康', '對所有族群不健康', '非常不健康', '危害'],
    risk: '船長貓有點擔心：今天的天氣可能有危險。', riskWhy: { rain: '大雨', wind: '強風', storm: '雷雨', air: '空氣品質不佳' },
    riskDo: '出門前請先查看官方警特報。若已遇到狀況，請按「我需要協助」。', aqiNote: 'AQI 為模式估計值（Open-Meteo），非環境部測站資料。',
    aqiTip: '空氣品質不佳，敏感族群請減少戶外活動或配戴口罩。' }
};
M.vi = { ...M.en, lastHour: 'Mưa · 1 giờ qua', past24: 'Mưa · 24 giờ qua', next3: 'Mưa · 3 giờ tới', total: 'Lượng mưa dự kiến', chance: 'Khả năng mưa',
  wind: 'Gió', uv: 'UV', aqi: 'Chất lượng không khí (AQI)', level: n => `Cấp ${n}`, gust: 'tối đa',
  rainBand: ['Khô ráo', 'Mưa nhỏ', 'Mưa vừa', 'Mưa lớn', 'Mưa rất lớn'],
  beaufort: ['Lặng gió', 'Gió rất nhẹ', 'Gió nhẹ', 'Gió dịu', 'Gió vừa', 'Gió mát', 'Gió mạnh', 'Gió khá mạnh', 'Gió bão', 'Bão mạnh', 'Bão', 'Bão rất mạnh', 'Siêu bão'],
  uvBand: ['Thấp', 'Trung bình', 'Cao', 'Rất cao', 'Nguy hiểm'], aqiBand: ['Tốt', 'Trung bình', 'Kém với nhóm nhạy cảm', 'Có hại', 'Rất có hại', 'Nguy hại'],
  risk: 'Captain Cat hơi lo: thời tiết hôm nay có thể nguy hiểm.', riskWhy: { rain: 'mưa lớn', wind: 'gió mạnh', storm: 'dông', air: 'không khí ô nhiễm' },
  riskDo: 'Hãy xem cảnh báo chính thức trước khi ra ngoài. Nếu bạn đang gặp sự cố, bấm “Tôi cần giúp đỡ”.', aqiNote: 'AQI là ước tính từ mô hình (Open-Meteo), không phải trạm đo của Bộ Môi trường.',
  aqiTip: 'Không khí kém. Người nhạy cảm nên hạn chế ra ngoài hoặc đeo khẩu trang.' };
export const metricText = lang => M[lang] || M.en;

const BEAUFORT_KMH = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
export const beaufort = kmh => BEAUFORT_KMH.filter(limit => kmh >= limit).length;
export const uvBand = uv => uv >= 11 ? 4 : uv >= 8 ? 3 : uv >= 6 ? 2 : uv >= 3 ? 1 : 0;
export const aqiBand = aqi => aqi > 300 ? 5 : aqi > 200 ? 4 : aqi > 150 ? 3 : aqi > 100 ? 2 : aqi > 50 ? 1 : 0;
// Rain bands by hourly amount, matching CWA's heavy-rain threshold of 40 mm in one hour.
export const rainBand = mmPerHour => mmPerHour >= 100 ? 4 : mmPerHour >= 40 ? 3 : mmPerHour >= 10 ? 2 : mmPerHour > 0 ? 1 : 0;
// 24-hour bands: CWA heavy rain 80 mm, extremely heavy rain 200 mm.
export const rain24Band = mm => mm >= 200 ? 4 : mm >= 80 ? 3 : mm >= 20 ? 2 : mm > 0 ? 1 : 0;

// Sums hourly rain ending at the current hour. Open-Meteo hourly values are the amount in the preceding hour.
export function rainSummary(times, amounts, nowIso) {
  const i = times.indexOf(String(nowIso).slice(0, 13) + ':00');
  if (i < 0) return null;
  const sum = (from, to) => Math.round(amounts.slice(Math.max(0, from), to).reduce((a, b) => a + (b || 0), 0) * 10) / 10;
  return { lastHour: sum(i, i + 1), past24: sum(i - 23, i + 1), next3: sum(i + 1, i + 4) };
}

// CWA warns of heavy rain at 80 mm in 24 h or 40 mm in 1 h; Beaufort 7+ is near-gale.
export function risks(day, now) {
  const found = [];
  if (!day) return found;
  if (day.code >= 95) found.push('storm');
  if (day.total >= 80 || (now?.rainNow && (now.rainNow.past24 >= 80 || now.rainNow.lastHour >= 40))) found.push('rain');
  if (beaufort(day.wind) >= 7) found.push('wind');
  if (now?.aqi > 150) found.push('air');
  return found;
}

export function conditions(day) {
  if (!day) return {};
  const storm = day.code >= 95, rainCode = [61, 63, 65, 66, 67, 80, 81, 82].includes(day.code);
  return {
    storm, wet: !storm && (day.rain >= 60 || (rainCode && day.rain >= 40)), showers: !storm && day.rain >= 30 && day.rain < 60,
    hot: day.max >= 32, uv: day.uv >= 8, cool: day.min <= 14, windy: day.wind >= 40, fog: [45, 48].includes(day.code),
    badAir: day.aqi > 100
  };
}

export function weatherAdvice(day, lang = 'en') {
  const t = text(lang), c = conditions(day);
  if (!day) return { headline: t.head.none, tips: [t.tip.easy] };
  const headline = t.head[['storm', 'wet', 'hot', 'showers', 'windy', 'fog'].find(k => c[k]) || 'nice'];
  const tips = [];
  if (c.storm) tips.push(t.tip.storm);
  if (c.wet || c.showers) tips.push(t.tip.umbrella);
  if (c.hot) tips.push(t.tip.water);
  if (c.uv) tips.push(t.tip.uv);
  if (c.cool) tips.push(t.tip.cool);
  if (c.windy) tips.push(t.tip.wind);
  if (c.fog) tips.push(t.tip.fog);
  if (c.badAir) tips.push(metricText(lang).aqiTip);
  tips.push(t.tip.easy);
  return { headline, tips };
}

export function nearestCity(cities, lat, lon) {
  return cities.map(city => ({ city, km: distanceKm(lat, lon, city.lat, city.lon) })).sort((a, b) => a.km - b.km)[0];
}

function score(place, slot, c) {
  let s = 0;
  if (slot === 'evening') { if (place.time === 'evening') s += 3; else if (place.time === 'any') s += 1; else return -Infinity; }
  else if (place.time === 'evening') return -Infinity;
  if (c.wet || c.storm) s += place.kind === 'indoor' ? 4 : place.kind === 'mixed' ? 1 : -4;
  else if (c.showers) s += place.kind === 'indoor' ? 1 : place.kind === 'outdoor' ? -1 : 0;
  else if (!c.hot) s += place.kind === 'outdoor' ? 1 : 0;
  if (c.hot && slot === 'afternoon') s += place.kind === 'indoor' ? 3 : place.kind === 'outdoor' ? -3 : 0;
  if (c.hot && slot === 'morning' && place.kind === 'outdoor') s += 1;
  if (c.windy && place.kind === 'outdoor') s -= 1;
  if (c.badAir && place.kind === 'outdoor') s -= 2;
  return s;
}
function reasonFor(place, slot, c) {
  if (slot === 'evening' && place.time === 'evening') return 'evening';
  if ((c.wet || c.storm || c.showers) && place.kind === 'indoor') return 'rain';
  if (c.hot && slot === 'afternoon' && place.kind === 'indoor') return 'heat';
  if (c.hot && place.kind !== 'indoor') return 'early';
  if (!c.wet && !c.storm && !c.showers && place.kind !== 'indoor' && Object.keys(c).length) return 'nice';
  return 'plain';
}

// Picks one place per time slot: weather fit first, then the shortest hop from the previous stop.
export function buildItinerary(places, day, { length = 'full', origin = null } = {}) {
  const c = conditions(day), used = new Set(), stops = [];
  // Skip places the official list marks as not operating normally (for example Taroko after earthquakes).
  const open = places.filter(p => !p.verified || p.verified.status === 1);
  const pool = c.storm ? open.filter(p => p.kind !== 'outdoor') : open;
  let previous = origin;
  for (const slot of length === 'half' ? ['morning', 'afternoon'] : ['morning', 'afternoon', 'evening']) {
    const ranked = pool.filter(p => !used.has(p)).map(place => ({ place, s: score(place, slot, c),
      km: previous ? distanceKm(previous.lat, previous.lon, place.lat, place.lon) : 0 }))
      .filter(r => r.s > -Infinity).sort((a, b) => b.s - a.s || a.km - b.km);
    if (!ranked.length) continue;
    const { place } = ranked[0];
    used.add(place); stops.push({ slot, place, reason: reasonFor(place, slot, c) }); previous = place;
  }
  return stops;
}

// The six tiles: today shows measured-so-far rain and air quality; later days show forecast totals.
export function metricTiles(day, now, lang = 'en') {
  const m = metricText(lang), mm = v => (Math.round(v * 10) / 10) + ' mm';
  const tile = (icon, label, value, band, cls) => `<div class="metric ${cls}"><span class="m-icon" aria-hidden="true">${icon}</span>
    <span class="m-label">${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(band)}</small></div>`;
  const tiles = [];
  if (now?.rainNow) {
    tiles.push(tile('💧', m.lastHour, mm(now.rainNow.lastHour), m.rainBand[rainBand(now.rainNow.lastHour)], 'rain-' + rainBand(now.rainNow.lastHour)));
    tiles.push(tile('🌧️', m.past24, mm(now.rainNow.past24), m.rainBand[rain24Band(now.rainNow.past24)], 'rain-' + rain24Band(now.rainNow.past24)));
    tiles.push(tile('⏱️', m.next3, mm(now.rainNow.next3), `${m.chance} ${day.rain}%`, 'rain-' + rainBand(now.rainNow.next3 / 3)));
  } else {
    tiles.push(tile('🌧️', m.total, mm(day.total), `${m.chance} ${day.rain}%`, 'rain-' + rain24Band(day.total)));
  }
  const windNow = now ? now.wind : day.wind, b = beaufort(windNow);
  tiles.push(tile('🎐', m.wind, `${m.level(b)} · ${m.beaufort[b]}`, `${Math.round(windNow)} km/h${now ? ` · ${m.gust} ${m.level(beaufort(day.wind))}` : ''}`, 'wind-' + (b >= 7 ? 3 : b >= 6 ? 2 : b >= 4 ? 1 : 0)));
  const uvNow = now ? now.uv ?? day.uv : day.uv, u = uvBand(uvNow);
  tiles.push(tile('☀️', m.uv, String(Math.round(uvNow)), `${m.uvBand[u]}${now ? ` · ${m.gust} ${Math.round(day.uv)}` : ''}`, 'uv-' + u));
  if (now?.aqi != null) tiles.push(tile('😷', m.aqi, String(Math.round(now.aqi)), `${m.aqiBand[aqiBand(now.aqi)]}${now.pm25 != null ? ` · PM2.5 ${Math.round(now.pm25)}` : ''}`, 'aqi-' + aqiBand(now.aqi)));
  return tiles.join('');
}

const forecastCache = new Map();
export async function fetchForecast(city, { signal } = {}) {
  const hit = forecastCache.get(city.id);
  if (hit && Date.now() - hit.at < 15 * 60_000) return hit.data;
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + city.lat + '&longitude=' + city.lon +
    '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index' +
    '&hourly=precipitation' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max,wind_speed_10m_max' +
    '&timezone=Asia%2FTaipei&past_days=1&forecast_days=3';
  const air = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + city.lat + '&longitude=' + city.lon +
    '&current=us_aqi,pm2_5&timezone=Asia%2FTaipei';
  const timeout = AbortSignal.timeout(9000), options = { signal: signal ? AbortSignal.any([signal, timeout]) : timeout, referrerPolicy: 'no-referrer' };
  const [response, airResult] = await Promise.all([fetch(url, options),
    fetch(air, options).then(r => r.ok ? r.json() : null).catch(() => null)]);
  if (!response.ok) throw Error('weather ' + response.status);
  const raw = await response.json(), d = raw.daily, today = raw.current.time.slice(0, 10);
  const aqi = Number.isFinite(airResult?.current?.us_aqi) ? airResult.current.us_aqi : null;
  const data = {
    current: { temp: raw.current.temperature_2m, feels: raw.current.apparent_temperature, code: raw.current.weather_code,
      wind: raw.current.wind_speed_10m, uv: raw.current.uv_index, aqi, pm25: airResult?.current?.pm2_5 ?? null,
      rainNow: rainSummary(raw.hourly.time, raw.hourly.precipitation, raw.current.time) },
    days: d.time.map((date, i) => ({ date, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i],
      rain: d.precipitation_probability_max[i] ?? 0, total: d.precipitation_sum[i] ?? 0, uv: d.uv_index_max[i] ?? 0, wind: d.wind_speed_10m_max[i] ?? 0,
      aqi: date === today ? aqi : null }))
      .filter(day => day.date >= today).slice(0, 3)
  };
  forecastCache.set(city.id, { at: Date.now(), data });
  return data;
}

// Both chat entry points use the same forecast provider and city selection as Explore.
export async function weatherFor(atlas, selectedCity, request, options) {
  const name = value => String(value || '').replace(/台/g, '臺').replace(/[市縣]$/, '');
  const explicit = request.place && atlas.cities.find(city => name(city.name[1]) === name(request.place));
  const city = explicit || (request.place && request.center
    ? { ...request.center, id: request.place, name: [] } : selectedCity);
  if (!city || (request.place && !explicit && !request.center)) return null;
  const forecast = await fetchForecast(city, options);
  return { label: city.name, day: forecast.days[request.weatherDay || 0], current: forecast.current };
}

let atlasPromise;
export function loadAtlas() {
  atlasPromise ||= fetch('./assets/attractions.json').then(r => { if (!r.ok) throw Error(); return r.json(); });
  atlasPromise.catch(() => { atlasPromise = null; });
  return atlasPromise;
}
let officialPromise;
export function loadOfficial() {
  officialPromise ||= fetch('./assets/attractions-official.json').then(r => { if (!r.ok) throw Error(); return r.json(); });
  officialPromise.catch(() => { officialPromise = null; });
  return officialPromise;
}

const OFFICIAL = {
  en: { nearbyTitle: 'More places nearby · official list', fromYou: 'Nearest to your location.', fromCity: c => `Nearest to central ${c}.`,
    search: 'Search (Chinese name, city or district)', website: 'Website', unavailable: 'The official list could not be loaded.',
    note: (n, d) => `${n.toLocaleString()} operating attractions from Taiwan Tourism Administration open data (updated ${d}, Open Government Data License v1.0). Names are in Chinese. Indoor/outdoor is SafeReady’s estimate from the name.`,
    verified: 'Official listing', closed: 'Official list: not operating normally', unverified: 'Not in the official list · check before going' },
  zh: { nearbyTitle: '附近更多景點 · 官方資料', fromYou: '依距離你的位置排序。', fromCity: c => `依距離${c}市中心排序。`,
    search: '搜尋（名稱、縣市或鄉鎮）', website: '網站', unavailable: '無法載入官方景點資料。',
    note: (n, d) => `資料來源：交通部觀光署觀光資訊資料庫，共 ${n.toLocaleString()} 處營運中景點（更新於 ${d}，政府資料開放授權條款第1版）。室內／戶外為 SafeReady 依名稱推估。`,
    verified: '官方登錄景點', closed: '官方資料：非正常營運', unverified: '不在官方資料中，出發前請確認' }
};
Object.assign(OFFICIAL.en, { chatPlan: q => `🐱 Captain Cat’s plan for “${q}”`, planReset: 'Back to the suggested plan' });
Object.assign(OFFICIAL.zh, { chatPlan: q => `🐱 船長貓依「${q}」排的行程`, planReset: '回到建議行程' });
OFFICIAL.vi = { ...OFFICIAL.en, chatPlan: q => `🐱 Lịch trình Captain Cat làm cho “${q}”`, planReset: 'Quay lại lịch trình gợi ý', nearbyTitle: 'Thêm địa điểm gần đây · danh sách chính thức', fromYou: 'Gần vị trí của bạn nhất.', fromCity: c => `Gần trung tâm ${c} nhất.`,
  search: 'Tìm (tên tiếng Trung, thành phố, quận)', website: 'Trang web', unavailable: 'Không tải được danh sách chính thức.',
  note: (n, d) => `${n.toLocaleString()} địa điểm đang hoạt động từ dữ liệu mở của Cơ quan Du lịch Đài Loan (cập nhật ${d}, giấy phép Open Government Data v1.0). Tên bằng tiếng Trung. Trong nhà/ngoài trời là SafeReady ước tính theo tên.`,
  verified: 'Có trong danh sách chính thức', closed: 'Danh sách chính thức: không hoạt động bình thường', unverified: 'Không có trong danh sách chính thức · kiểm tra trước khi đi' };
const officialText = lang => OFFICIAL[lang] || OFFICIAL.en;

export function verifiedBadge(place, lang = 'en') {
  const o = officialText(lang), v = place.verified;
  if (!v) return `<small class="verify unverified">⚠ ${esc(o.unverified)}</small>`;
  if (v.status !== 1) return `<small class="verify closed">⛔ ${esc(o.closed)}</small>`;
  return `<small class="verify ok">✓ ${esc(o.verified)}${v.hours ? ` · <span lang="zh-Hant">${esc(v.hours)}</span>` : ''}</small>`;
}

// Nearest official attractions to a point, optionally filtered by kind and a search text.
export function nearbyOfficial(rows, from, { filter = 'all', query = '', limit = 12 } = {}) {
  const q = query.trim().replace(/台/g, '臺');
  return rows.filter(r => (filter === 'all' || r[6] === filter || (filter === 'indoor' && r[6] === 'mixed')) &&
      (!q || (r[1] + r[2] + r[3]).replace(/台/g, '臺').includes(q) || ((r[10] || '') + ' ' + (r[11] || '')).toLowerCase().includes(q.toLowerCase())))
    .map(row => ({ row, km: distanceKm(from.lat, from.lon, row[4], row[5]) }))
    .sort((a, b) => a.km - b.km).slice(0, limit);
}

export const readCity = () => { try { return localStorage.getItem('sr-city') || 'taipei'; } catch { return 'taipei'; } };
const saveCity = id => { try { localStorage.setItem('sr-city', id); } catch {} };

// Small weather chip for the home page.
export function mountHomeWeather(host, lang) {
  const controller = new AbortController(), t = text(lang);
  host.innerHTML = `<span class="hw-icon">🌤️</span><span>${esc(t.loading)}</span>`;
  loadAtlas().then(atlas => {
    const city = atlas.cities.find(c => c.id === readCity()) || atlas.cities[0];
    return fetchForecast(city, { signal: controller.signal }).then(f => {
      const s = describeSky(f.current.code, lang), today = f.days[0];
      host.innerHTML = `<span class="hw-icon" aria-hidden="true">${s.emoji}</span><span><strong>${esc(pick(city.name, lang))} · ${Math.round(f.current.temp)}°C</strong>
        <small>${esc(s.label)} · ${Math.round(today.min)}–${Math.round(today.max)}°C · ${esc(t.rain)} ${today.rain}%</small></span>`;
    });
  }).catch(() => { if (!controller.signal.aborted) host.innerHTML = `<span class="hw-icon">🐾</span><small>${esc(t.offline.split('.')[0])}.</small>`; });
  return () => controller.abort();
}

export function mountExplore(host, lang) {
  const t = text(lang), controller = new AbortController();
  const state = { cityId: readCity(), day: 0, length: 'full', filter: 'all', origin: null, located: '', forecast: null, failed: false, query: '', chatPlan: null };
  const o = officialText(lang);
  let atlas = null, official = null, disposeChat = () => {};
  // The chat lives outside the part that redraws, so the conversation survives filter and day changes.
  const outer = host;
  outer.innerHTML = '<div id="ex-chat"></div><div id="ex-body"></div>';
  host = outer.querySelector('#ex-body');
  // Places to eat near the chosen point: up to 3 MICHELIN places, then official restaurants with photos first.
  // (The 5,790 official attractions are no longer listed here; the chatbot searches them for requests.)
  let foodData = null;
  function drawFood() {
    const list = host.querySelector('#ex-food-list');
    if (!list) return;
    if (!foodData) {
      Promise.all([loadRestaurants(), loadMichelin()]).then(([restaurants, michelin]) => {
        foodData = { restaurants, michelin };
        if (state.chatPlan) draw();
        else drawFood();
      })
        .catch(() => { if (list.isConnected) list.innerHTML = `<li>${esc(recText(lang).foodNone)}</li>`; });
      return;
    }
    const r = recText(lang), ct = chatText(lang), from = state.origin || city();
    const found = recommendFood({ restaurants: foodData.restaurants.rows, michelin: foodData.michelin.picks, from, limit: 30,
      request: { topics: ['food'], foodKinds: [], michelin: false, starred: false, place: null, center: null } });
    // Official restaurants within 10 km (shopping streets left out), photos first; more MICHELIN places fill the rest
    // (Taipei City has no official restaurant records, so there it is mostly MICHELIN).
    const local = found.filter(x => x.kind === 'restaurant' && x.km <= 10 && !/商圈|商店街|[路街]$/.test(x.row[1]))
      .sort((a, b) => (!a.row[10] - !b.row[10]) || a.km - b.km).slice(0, 5);
    const stars = recommendFood({ michelin: foodData.michelin.picks, from, limit: 8,
      request: { topics: ['food'], foodKinds: [], michelin: true, starred: false, place: null, center: null } });
    const shown = [...stars.slice(0, Math.max(3, 8 - local.length)), ...local].slice(0, 8);
    const gmaps = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
    list.innerHTML = shown.length ? shown.map(x => {
      if (x.kind === 'michelin') {
        const p = x.pick, where = areaName(p.city, 'en');
        return `<li class="photo-card">${photoBox(null, FOOD_ICON[p.food[0]] || '🍽️')}<div class="photo-body"><span class="guide-badge michelin">${esc(ct.award[p.award])}</span>
          <strong lang="en">${esc(p.name)}</strong><small>${esc(ct.foodKind[p.food[0]] || '')} · ${esc(areaName(p.city, lang))}</small>
          <p class="inline"><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">MICHELIN ↗</a><a href="${gmaps(p.name + ', ' + where + ', Taiwan')}" target="_blank" rel="noopener noreferrer">${esc(r.photos)} ↗</a></p></div></li>`;
      }
      const [, zh, cityName, town, lat, lon, , , , romanized, photo] = x.row, k = foodKindOf(x.row);
      return `<li class="photo-card">${photoBox(photo, FOOD_ICON[k] || '🍽️')}<div class="photo-body">
        <strong lang="${lang === 'zh' || !romanized ? 'zh-Hant' : lang}">${esc(lang === 'zh' ? zh : romanized || zh)}</strong>${lang !== 'zh' ? `<small class="zh-name" lang="zh-Hant">${esc(zh)}</small>` : ''}
        <small>${k ? esc(ct.foodKind[k]) + ' · ' : ''}${esc(lang === 'zh' ? cityName + town : areaName(cityName, lang))} · ${kmText(x.km)}</small>
        <p class="inline"><a href="https://www.google.com/maps/search/?api=1&query=${lat},${lon}" target="_blank" rel="noopener noreferrer">${esc(text(lang).open)} ↗</a><a href="${gmaps(zh + ' ' + cityName + town)}" target="_blank" rel="noopener noreferrer">${esc(r.photos)} ↗</a></p></div></li>`;
    }).join('') : `<li>${esc(r.foodNone)}</li>`;
    guardPhotos(list);
  }
  host.innerHTML = `<p class="hint">${esc(t.loading)}</p>`;

  const city = () => atlas.cities.find(c => c.id === state.cityId) || atlas.cities[0];
  let weatherSequence = 0;
  async function loadWeather() {
    const sequence = ++weatherSequence;
    state.forecast = null; state.failed = false; draw();
    try {
      const forecast = await fetchForecast(city(), { signal: controller.signal });
      if (sequence !== weatherSequence || controller.signal.aborted) return;
      state.forecast = forecast;
    } catch {
      if (sequence !== weatherSequence || controller.signal.aborted) return;
      state.failed = true;
    }
    draw();
  }
  function draw() {
    if (!host.isConnected && atlas) return;
    const c = city(), places = atlas.places.filter(p => p.city === c.id);
    const day = state.forecast?.days[state.day] || null;
    const advice = weatherAdvice(day, lang), plan = buildItinerary(places, day, { length: state.length, origin: state.origin });
    const r = recText(lang), recs = recommendedNear(atlas.places, state.origin || c, { filter: state.filter });
    const maps = p => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
    const weatherBox = state.failed ? `<p class="hint">${esc(t.offline)}</p>` : !day ? `<p class="hint">${esc(t.loading)}</p>` : (() => {
      const s = describeSky(day.code, lang), now = state.day === 0 ? state.forecast.current : null;
      return `<div class="wx-main"><span class="wx-emoji" aria-hidden="true">${s.emoji}</span><div><strong class="wx-temp">${now ? Math.round(now.temp) + '°C' : Math.round(day.max) + '°C'}</strong>
        <p>${esc(s.label)} · ${Math.round(day.min)}–${Math.round(day.max)}°C${now ? ` · ${esc(t.feels)} ${Math.round(now.feels)}°C` : ''}</p></div></div>
        <div class="metrics">${metricTiles(day, now, lang)}</div>${now?.aqi != null ? `<p class="hint small-note">${esc(metricText(lang).aqiNote)}</p>` : ''}`;
    })();
    const danger = day ? risks(day, state.day === 0 ? state.forecast.current : null) : [];
    const mt = metricText(lang);
    const riskBox = danger.length ? `<section class="card risk-banner" role="alert"><span class="risk-icon" aria-hidden="true">⚠️</span><div>
      <strong>${esc(mt.risk)}</strong> <span>(${danger.map(k => esc(mt.riskWhy[k])).join(', ')})</span><p>${esc(mt.riskDo)}</p>
      <p class="inline"><a class="btn help-btn" href="#guide">🆘 ${esc(t.help)}</a><a href="https://www.cwa.gov.tw/eng/" target="_blank" rel="noopener noreferrer">${esc(t.updates)}</a></p></div></section>` : '';
    host.innerHTML = `<div class="explore">
      <section class="card cat-says"><img src="./assets/captain-cat.webp" alt="" width="96" height="96"><div class="bubble small">
        <p class="eyebrow">Captain Cat</p><p><strong>${esc(t.hi)}</strong> ${esc(advice.headline)}</p></div></section>${riskBox}
      <section class="card explore-controls">
        <label>${esc(t.city)} <select id="ex-city">${atlas.cities.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(pick(x.name, lang))}</option>`).join('')}</select></label>
        <button class="btn" type="button" id="ex-locate">📍 ${esc(t.locate)}</button>
        <div class="segmented" role="group" aria-label="${esc(t.weather)}">${t.days.map((d, i) => `<button type="button" data-day="${i}" aria-pressed="${i === state.day}">${esc(d)}</button>`).join('')}</div>
        <p class="hint" id="ex-located" role="status">${esc(state.located)}</p><small>${esc(t.privacy)}</small>
      </section>
      <div class="explore-grid">
        <section class="card weather-card"><h2>${esc(t.weather)} · ${esc(pick(c.name, lang))}</h2>${weatherBox}
          <h3>${esc(t.tips)}</h3><ul class="tips">${advice.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          <p class="help-line">${esc(t.always)} <a class="btn help-btn" href="#guide">🆘 ${esc(t.help)}</a> <a href="https://www.cwa.gov.tw/eng/" target="_blank" rel="noopener noreferrer">${esc(t.updates)}</a></p></section>
        <section class="card plan-card"><div class="plan-head"><h2>${esc(t.plan)}</h2>
          ${state.chatPlan ? `<button type="button" class="btn" id="ex-plan-reset">${esc(o.planReset)}</button>` : `<div class="segmented" role="group" aria-label="${esc(t.plan)}">${['half', 'full'].map(k => `<button type="button" data-length="${k}" aria-pressed="${state.length === k}">${esc(t[k])}</button>`).join('')}</div>`}</div>
          ${state.chatPlan ? `<p class="hint chat-plan-from">${esc(o.chatPlan(state.chatPlan.ask))}</p>${(state.chatPlan.notes || []).map((x, i) => `<p class="${i === 0 && x.startsWith('☔') ? 'plan-warning' : 'hint'}">${esc(x)}</p>`).join('')}<ol class="timeline">${state.chatPlan.stops.map(s => {
            const photo = matchStopPhoto(s, { picks: atlas.places, officialRows: official?.rows, restaurantRows: foodData?.restaurants?.rows });
            return `<li class="plan-stop">${photoBox(photo, s.icon || '📍')}<div class="plan-stop-body"><span class="slot">${esc(t.slot[s.slot])}</span><strong>${s.icon} ${esc(s.title)}</strong>
              ${s.zh ? `<small class="zh-name" lang="zh-Hant">${esc(s.zh)}</small>` : ''}<small>${esc(s.label)}</small>
              <span class="inline">${s.more ? `<a href="${esc(s.more)}" target="_blank" rel="noopener noreferrer">MICHELIN ↗</a> ` : ''}<a href="${esc(s.maps)}" target="_blank" rel="noopener noreferrer">${esc(t.open)} ↗</a></span></div></li>`;
          }).join('')}</ol>` :
          `<ol class="timeline">${plan.map(s => `<li class="plan-stop">${photoBox(s.place.photo, s.place.kind === 'indoor' ? '🏛️' : '🏞️')}<div class="plan-stop-body"><span class="slot">${esc(t.slot[s.slot])}</span><strong>${esc(pick(s.place.name, lang))}</strong>
            <small>${esc(t.reason[s.reason])} · ${esc(t.hours(s.place.hours))}</small><p>${esc(pick(s.place.about, lang))}</p>
            <a href="${maps(s.place)}" target="_blank" rel="noopener noreferrer">${esc(t.open)} ↗</a></div></li>`).join('')}</ol>`}</section>
      </div>
      <section class="card"><div class="plan-head"><div><h2>${esc(r.title)}</h2><p class="hint">${esc(state.origin ? r.near : r.around(pick(c.name, lang)))}</p></div>
        <div class="segmented" role="group">${['all', 'indoor', 'outdoor'].map(k => `<button type="button" data-filter="${k}" aria-pressed="${state.filter === k}">${esc(t[k])}</button>`).join('')}</div></div>
        <ul class="photo-grid">${recs.length ? recs.map(({ place: p, km }) => `<li class="photo-card">${photoBox(p.photo, p.kind === 'indoor' ? '🏛️' : '🏞️')}<div class="photo-body">
          <span class="kind ${p.kind}">${esc(t[p.kind])}</span>${p.guide ? `<span class="guide-badge">${esc(r.guide(p.guide))}</span>` : ''}
          <strong>${esc(pick(p.name, lang))}</strong>${lang !== 'zh' && p.name[1] ? `<small class="zh-name" lang="zh-Hant">${esc(p.name[1])}</small>` : ''}
          <p>${esc(pick(p.about, lang))}</p>${p.caution ? `<p class="caution">⚠️ ${esc(pick(p.caution, lang))}</p>` : ''}
          ${verifiedBadge(p, lang)}<p class="inline"><small>${kmText(km)}</small><a href="${maps(p)}" target="_blank" rel="noopener noreferrer">${esc(t.open)} ↗</a></p></div></li>`).join('') : `<li>${esc(t.none)}</li>`}</ul>
        <p class="hint small-note">${esc(r.from(atlas.guide?.source || 'Taiwan Tourism Guide Book'))} ${esc(r.closedSkip)}</p></section>
      <section class="card" id="ex-food"><h2>${esc(r.food)}</h2><p class="hint">${esc(state.origin ? r.near : r.around(pick(c.name, lang)))}</p>
        <ul class="photo-grid" id="ex-food-list"><li>${esc(t.loading)}</li></ul><p class="hint small-note">${esc(r.foodNote)}</p></section>
      ${transportCard(c.id, pick(c.name, lang), lang)}
      <p class="hint">${esc(t.sources)} ${esc(atlas.edition)}</p></div>`;
    guardPhotos(host);
    drawFood();

    host.querySelector('#ex-city').onchange = e => { state.cityId = e.target.value; state.origin = null; state.located = ''; saveCity(state.cityId); loadWeather(); };
    host.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { state.day = Number(b.dataset.day); draw(); });
    host.querySelectorAll('[data-length]').forEach(b => b.onclick = () => { state.length = b.dataset.length; draw(); });
    const reset = host.querySelector('#ex-plan-reset');
    if (reset) reset.onclick = () => { state.chatPlan = null; draw(); };
    host.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { state.filter = b.dataset.filter; draw(); });
    host.querySelector('#ex-locate').onclick = () => {
      if (!navigator.geolocation) { state.located = t.locateFail; draw(); return; }
      host.querySelector('#ex-located').textContent = t.locating;
      navigator.geolocation.getCurrentPosition(pos => {
        if (controller.signal.aborted) return;
        const { latitude: lat, longitude: lon } = pos.coords, near = nearestCity(atlas.cities, lat, lon);
        state.origin = { lat, lon }; state.cityId = near.city.id; saveCity(state.cityId);
        state.located = t.nearest(pick(near.city.name, lang), Math.round(near.km)); loadWeather();
      }, () => { if (!controller.signal.aborted) { state.located = t.locateFail; draw(); } }, { maximumAge: 600_000, timeout: 12_000 });
    };
  }
  loadAtlas().then(data => {
    if (controller.signal.aborted) return;
    atlas = data;
    loadOfficial().then(d => { if (!controller.signal.aborted) { official = d; if (state.chatPlan) draw(); } }).catch(() => {});
    disposeChat = mountChat(outer.querySelector('#ex-chat'), lang, () => ({
      rows: loadOfficial(), picks: atlas.places, from: state.origin || city(), cityName: pick(city().name, lang),
      located: Boolean(state.origin), forecast: (request, options) => weatherFor(atlas, city(), request, options), day: state.forecast?.days[state.day] || null,
      showPlan: (stops, ask, notes = []) => { state.chatPlan = { stops, notes, ask: ask.length > 80 ? ask.slice(0, 77) + '…' : ask }; draw(); }
    }));
    loadWeather();
  }).catch(() => { if (!controller.signal.aborted) host.innerHTML = `<p class="error">${esc(t.offline)}</p>`; });
  return () => { controller.abort(); disposeChat(); };
}
