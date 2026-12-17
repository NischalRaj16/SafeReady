// "Getting around": how to move in each city, written by the SafeReady team. Facts were checked against the
// operators' own sites (links below); fares and timetables change, so the app links to them instead of copying them.
// Network maps are the operators' copyright: the app links to the official map, it does not embed it.

const LINKS = {
  taipeiMetro: ['Taipei Metro', 'https://english.metro.taipei/'],
  ntMetro: ['New Taipei Metro (Circular Line, Danhai & Ankeng light rail)', 'https://www.ntmetro.com.tw/'],
  tyMetro: ['Taoyuan Airport MRT', 'https://www.tymetro.com.tw/'],
  tcMetro: ['Taichung MRT', 'https://www.tmrt.com.tw/'],
  khMetro: ['Kaohsiung Metro & Circular Light Rail', 'https://www.krtc.com.tw/eng/'],
  youbike: ['YouBike', 'https://www.youbike.com.tw/'],
  tra: ['Taiwan Railway (TR)', 'https://www.railway.gov.tw/tra-tip-web/tip?lang=EN_US'],
  hsr: ['Taiwan High Speed Rail', 'https://en.thsrc.com.tw/'],
  shuttle: ['Taiwan Tourist Shuttle', 'https://www.taiwantrip.com.tw/'],
  bus: ['Taiwan bus routes', 'https://www.taiwanbus.tw/'],
  easycard: ['EasyCard', 'https://www.easycard.com.tw/en/']
};

// Per city: metro links, whether YouBike runs there, the nearest HSR station, and a local tip.
const CITIES = {
  taipei: { metro: ['taipeiMetro'], youbike: true, hsr: 'Taipei', tip: 'metroCity' },
  newtaipei: { metro: ['taipeiMetro', 'ntMetro'], youbike: true, hsr: 'Banqiao', tip: 'metroCity' },
  taoyuan: { metro: ['tyMetro'], youbike: true, hsr: 'Taoyuan', tip: 'airport' },
  hsinchu: { metro: [], youbike: true, hsr: 'Hsinchu', tip: 'busTown' },
  taichung: { metro: ['tcMetro'], youbike: true, hsr: 'Taichung', tip: 'busCity' },
  tainan: { metro: [], youbike: false, hsr: 'Tainan', tip: 'tainan' },
  kaohsiung: { metro: ['khMetro'], youbike: true, hsr: 'Zuoying', tip: 'metroCity' },
  yilan: { metro: [], youbike: false, hsr: null, tip: 'east' },
  hualien: { metro: [], youbike: false, hsr: null, tip: 'east' }
};

const COPY = {
  en: {
    title: c => `🚇 Getting around ${c}`, intro: 'One stored-value card works on metro, buses, YouBike and in convenience stores.',
    card: ['💳 EasyCard / iPASS', 'Buy one at a metro station or convenience store and top it up with cash. Tap it on the reader to pay.'],
    metro: ['🚇 Metro (MRT)', 'Fast and simple: buy a token or tap your card at the gate. No eating or drinking past the gates. Stand on the right of escalators.'],
    noMetro: ['🚌 No metro here', 'Use city buses, Taiwan Railway and taxis. Plan bus trips ahead: they can be less frequent outside the city centre.'],
    bus: ['🚌 City buses', 'Many cities ask you to tap your card when getting on and again when getting off. Press the bell before your stop.'],
    youbike: ['🚲 YouBike', 'Rent at a dock with your EasyCard (register first in the YouBike app or at a kiosk). Ride on bike lanes, use lights at night.'],
    train: ['🚆 Trains between cities', 'Taiwan Railway stops in town centres; the High Speed Rail is fastest between west-coast cities.'],
    hsr: s => `Nearest High Speed Rail station: ${s}.`, noHsr: 'No High Speed Rail here: take Taiwan Railway (about 1–2.5 h from Taipei).',
    taxi: ['🚕 Taxis', 'Yellow taxis use a meter. Few drivers speak English: show the Chinese name of the place (shown on each card).'],
    tips: {
      metroCity: 'Tip: the metro is the easiest way around; buses fill the gaps.',
      airport: 'Tip: the Airport MRT links Taoyuan Airport with Taipei Main Station and the HSR Taoyuan station.',
      busTown: 'Tip: the HSR station is outside the city; a shuttle train or bus links it to the centre.',
      busCity: 'Tip: the MRT Green Line is short; most trips use the city’s many buses.',
      tainan: 'Tip: the old town is compact. Walk between sights, and use taxis or buses for longer hops.',
      east: 'Tip: the Taiwan Tourist Shuttle and local buses reach the main sights. Book train seats early on weekends.'
    },
    links: 'Official sites and maps', note: 'Fares and timetables change: check the official sites. Written by SafeReady; maps belong to each operator.'
  },
  vi: {
    title: c => `🚇 Đi lại ở ${c}`, intro: 'Một thẻ trả trước dùng được cho tàu điện, xe buýt, YouBike và cửa hàng tiện lợi.',
    card: ['💳 Thẻ EasyCard / iPASS', 'Mua ở ga tàu điện hoặc cửa hàng tiện lợi, nạp tiền mặt. Chạm thẻ vào máy đọc để trả tiền.'],
    metro: ['🚇 Tàu điện ngầm (MRT)', 'Nhanh và dễ: mua xu hoặc chạm thẻ ở cổng. Không ăn uống sau cổng soát vé. Đứng bên phải thang cuốn.'],
    noMetro: ['🚌 Ở đây không có tàu điện ngầm', 'Dùng xe buýt, tàu hỏa Đài Loan và taxi. Xem trước giờ xe buýt vì ngoài trung tâm xe thưa hơn.'],
    bus: ['🚌 Xe buýt', 'Nhiều thành phố yêu cầu chạm thẻ khi lên và cả khi xuống xe. Bấm chuông trước điểm dừng.'],
    youbike: ['🚲 YouBike', 'Thuê ở trạm bằng thẻ EasyCard (đăng ký trước trong app YouBike hoặc ở máy tại trạm). Đi làn xe đạp, bật đèn khi trời tối.'],
    train: ['🚆 Tàu đi giữa các thành phố', 'Tàu hỏa Đài Loan dừng ở trung tâm thị trấn; tàu cao tốc nhanh nhất giữa các thành phố bờ tây.'],
    hsr: s => `Ga tàu cao tốc gần nhất: ${s}.`, noHsr: 'Không có tàu cao tốc: đi tàu hỏa Đài Loan (khoảng 1–2,5 giờ từ Đài Bắc).',
    taxi: ['🚕 Taxi', 'Taxi màu vàng tính tiền theo đồng hồ. Ít tài xế nói tiếng Anh: hãy đưa tên tiếng Trung của địa điểm (có trên mỗi thẻ).'],
    tips: {
      metroCity: 'Mẹo: tàu điện ngầm là cách đi dễ nhất; xe buýt đi những chỗ tàu không tới.',
      airport: 'Mẹo: tàu điện sân bay nối sân bay Đào Viên với ga Đài Bắc và ga tàu cao tốc Đào Viên.',
      busTown: 'Mẹo: ga tàu cao tốc nằm ngoài thành phố; có tàu nhỏ hoặc xe buýt nối vào trung tâm.',
      busCity: 'Mẹo: tuyến MRT Xanh lá còn ngắn; đa số chuyến đi dùng xe buýt của thành phố.',
      tainan: 'Mẹo: phố cổ nhỏ gọn. Đi bộ giữa các điểm, đi xa hơn thì dùng taxi hoặc xe buýt.',
      east: 'Mẹo: xe Taiwan Tourist Shuttle và xe buýt địa phương tới được các điểm chính. Cuối tuần nên đặt vé tàu sớm.'
    },
    links: 'Trang và bản đồ chính thức', note: 'Giá vé và giờ chạy có thể thay đổi: xem trang chính thức. Nội dung do SafeReady viết; bản đồ thuộc về từng đơn vị vận hành.'
  },
  zh: {
    title: c => `🚇 ${c}交通`, intro: '一張儲值卡就能搭捷運、公車、騎 YouBike，也能在便利商店使用。',
    card: ['💳 悠遊卡／一卡通', '在捷運站或便利商店購買並以現金儲值，感應即可付款。'],
    metro: ['🚇 捷運', '購買單程票或刷卡進站。付費區內禁止飲食，搭手扶梯請靠右站。'],
    noMetro: ['🚌 這裡沒有捷運', '可搭市區公車、臺鐵或計程車；市區外公車班次較少，請先查好時刻。'],
    bus: ['🚌 市區公車', '許多城市上下車都要刷卡，到站前請按下車鈴。'],
    youbike: ['🚲 YouBike', '以悠遊卡在站點租借（需先在 YouBike App 或站點機台註冊）。請騎自行車道，夜間開燈。'],
    train: ['🚆 城際火車', '臺鐵停靠各地市中心；西部城市之間搭高鐵最快。'],
    hsr: s => `最近的高鐵站：${s}。`, noHsr: '這裡沒有高鐵，可搭臺鐵（從臺北約1至2.5小時）。',
    taxi: ['🚕 計程車', '黃色計程車跳表計費。可直接出示地點的中文名稱給司機看。'],
    tips: {
      metroCity: '小提醒：搭捷運最方便，公車補足捷運到不了的地方。', airport: '小提醒：機場捷運連接桃園機場、臺北車站與高鐵桃園站。',
      busTown: '小提醒：高鐵站在市區外，可轉乘區間車或接駁公車進市區。', busCity: '小提醒：捷運綠線路線不長，多數行程靠市區公車。',
      tainan: '小提醒：老城區範圍小，景點間可步行，較遠可搭計程車或公車。', east: '小提醒：台灣好行與地方公車可到主要景點，週末請提早訂火車票。'
    },
    links: '官方網站與路線圖', note: '票價與時刻可能變動，請以官方網站為準。內容由 SafeReady 撰寫，路線圖屬各營運單位。'
  }
};

const HSR_ZH = { Taipei: '臺北', Banqiao: '板橋', Taoyuan: '桃園', Hsinchu: '新竹', Taichung: '臺中', Tainan: '臺南', Zuoying: '左營' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The facts for one city, in one language (pure; tested).
export function transportFor(cityId, lang = 'en') {
  const city = CITIES[cityId] || CITIES.taipei, t = COPY[lang] || COPY.en;
  const items = [t.card, city.metro.length ? t.metro : t.noMetro, t.bus];
  if (city.youbike) items.push(t.youbike);
  items.push([t.train[0], t.train[1] + ' ' + (city.hsr ? t.hsr(lang === 'zh' ? HSR_ZH[city.hsr] : city.hsr) : t.noHsr)], t.taxi);
  const links = [...city.metro, ...(city.youbike ? ['youbike'] : []), 'tra', ...(city.hsr ? ['hsr'] : []), 'shuttle', 'bus', 'easycard'].map(k => LINKS[k]);
  return { items, tip: t.tips[city.tip], links };
}

export function transportCard(cityId, cityName, lang = 'en') {
  const t = COPY[lang] || COPY.en, info = transportFor(cityId, lang);
  return `<section class="card transport-card"><h2>${esc(t.title(cityName))}</h2><p class="hint">${esc(t.intro)}</p>
    <ul class="transport-list">${info.items.map(([head, body]) => `<li><strong>${esc(head)}</strong><p>${esc(body)}</p></li>`).join('')}</ul>
    <p class="transport-tip">${esc(info.tip)}</p>
    <h3>${esc(t.links)}</h3><p class="inline transport-links">${info.links.map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`).join('')}</p>
    <small class="hint">${esc(t.note)}</small></section>`;
}
