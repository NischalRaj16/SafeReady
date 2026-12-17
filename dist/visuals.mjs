// Illustrations describe protective actions. They do not represent a local route,
// an open shelter, or current conditions. Keep both languages with each action.
const handbook = 'https://prepare.mnd.gov.tw/emergency-responses';
export const visualGuides = [
  {
    id:'earthquake', name:['Earthquake','地震'],
    action:['While it shakes, drop low, cover your head and neck, and hold on.','搖晃時趴低、掩護頭頸，抓穩桌腳。'],
    place:['Indoors, take cover under a sturdy table within reach. Outdoors, stay in an open area away from buildings and wires. If driving, pull over safely and stay in the vehicle.','室內可就近躲到堅固桌下。在室外就留在遠離建物及電線的空曠處。開車時安全靠邊，留在車內。'],
    next:['After shaking stops, leave a damaged building by a clear stairway. Watch for aftershocks.','搖晃停止後，若建築物受損且樓梯暢通，沿樓梯撤離。留意餘震。'],
    alt:['A person crouches under a sturdy table, protecting their head and holding the table leg.','一人趴低在堅固桌下，保護頭部並抓住桌腳。'],
    source:['Central Weather Administration','中央氣象署','https://scweb.cwa.gov.tw/zh-tw/page/intro/11']
  },
  {
    id:'fire', name:['Building fire or smoke','建築物火災或濃煙'],
    action:['Use a clear exit stairway and close doors behind you. Avoid lifts.','沿無煙的逃生樓梯離開，隨手關門，勿搭電梯。'],
    place:['Go outside if the route is clear. If smoke blocks your way, retreat to a room where you can close the door between you and the smoke.','逃生路線暢通時撤到戶外。若濃煙擋住去路，退回能關門的房間，關門隔煙。'],
    next:['From a protected spot, call 119. Give the address, floor and room, especially if you are trapped.','在可安全通話處撥 119。說明地址、樓層及房間，若受困要特別告知。'],
    alt:['Smoke stays on one side of a closed door. A person calls for help from the other side.','濃煙在緊閉的門外，一人在門的另一側打電話求救。'],
    source:['Taipei City Fire Department','臺北市政府消防局','https://english.119.gov.taipei/News_Content.aspx?n=BC87E8ACAE8723FC&s=9EBCA931E507D57C']
  },
  {
    id:'flood', name:['Flood or rising water','淹水或水位上升'],
    action:['Move away from rising water. Keep out of flooded roads and underpasses, on foot and in a vehicle.','遠離上升的水位。無論步行或開車都避開淹水道路及地下道。'],
    place:['Take a dry route to higher ground. If floodwater cuts off your exit, seek a higher floor in a sturdy building and call 119 if trapped.','走未淹水的路線前往高地。若洪水阻斷出口，前往堅固建築物的較高樓層；受困時撥 119。'],
    next:['Follow local evacuation instructions. Recheck the route if conditions change.','依地方政府指示撤離，水況改變時重新確認路線。'],
    alt:['Rising water covers the low ground. An arrow on dry land points up the slope.','低處已被洪水淹沒，乾燥地面上的箭頭指向高地。'],
    source:['FEMA · Flood protection','美國聯邦緊急事務管理署 · 水災防護','https://www.ready.gov/sites/default/files/Spring_Flood_Fact_Sheet.pdf'],
    additional:['Taiwan Ministry of the Interior','內政部','https://www.moi.gov.tw/News_Content.aspx?n=4&s=332193&sms=9009']
  },
  {
    id:'tsunami', name:['Coastal tsunami','沿岸海嘯'],
    action:['On the coast, evacuate after strong or long shaking, or as soon as a tsunami warning is issued. If shaking continues, protect yourself until it stops.','在海邊經歷強烈或長時間搖晃，或收到海嘯警報，要立即避難。若仍在搖晃，先掩護，搖晃一停就撤離。'],
    place:['Follow signed tsunami routes on foot toward higher ground inland. If needed, use a designated vertical evacuation building.','依海嘯避難標示步行往內陸高地；必要時前往指定的垂直避難建築。'],
    next:['Remain at the refuge until authorities lift the warning.','留在避難處，等主管機關解除警報。'],
    alt:['A wave reaches the coast. The evacuation arrow leads inland and uphill, away from the shore.','海浪接近海岸，疏散箭頭指向遠離海岸的內陸高地。'],
    source:['Taiwan Public Safety Guide','臺灣全民安全指引',handbook]
  },
  {
    id:'typhoon', name:['Typhoon or severe wind','颱風或強風'],
    action:['During strong winds, stay inside a sound building and keep away from windows.','強風期間留在結構安全的建物內，遠離窗戶。'],
    place:['Use a protected interior area. If your area has an evacuation order, follow local directions to the designated shelter while the route is usable.','留在屋內受保護的空間。若發布撤離指示，依當地指引，趁路線可通行前往指定收容處所。'],
    next:['Check official warnings before venturing out. Follow flood or landslide instructions if these hazards develop.','外出前查閱官方警特報。若出現淹水或土石流危險，依該災害指引避難。'],
    alt:['Wind and rain are outside a house. A person shelters in the interior away from the window.','風雨在屋外，一人留在屋內遠離窗戶的地方。'],
    source:['Taiwan Public Safety Guide','臺灣全民安全指引',handbook]
  },
  {
    id:'landslide', name:['Landslide or debris flow','山崩或土石流'],
    action:['Leave the path of moving mud, rocks and streams. Follow evacuation directions promptly.','遠離土石移動的路徑及溪流，依疏散指示儘快撤離。'],
    place:['Move toward stable high ground to the side of the channel. Keep clear of unstable slopes, drainage channels and bridges.','往溪流兩側穩固的高地移動，避開不穩定邊坡、排水溝及橋梁。'],
    next:['Return only after local authorities say the area can be re-entered.','待地方政府確認可進入後再返回。'],
    alt:['Loose rocks follow a stream channel. An arrow points sideways out of the channel toward high ground.','土石沿溪溝移動，箭頭指向溪流側面的高地。'],
    source:['Agriculture Ministry · Debris flow guide','農業部農村發展及水土保持署','https://246.ardswc.gov.tw/EN/SelfPreparedness/Guide']
  },
  {
    id:'lost_hiker', name:['Lost on a trail','登山迷途'],
    action:['Stop walking when you lose the trail. Check your surroundings for immediate danger.','發現迷路先停下腳步，確認周遭是否有眼前的危險。'],
    place:['If your spot is safe, stay there where you can be found. Avoid descending into a stream valley to look for a shortcut.','若所在位置安全，留在容易被發現的地方，避免下切溪谷找捷徑。'],
    next:['Call 119 for mountain rescue. Give your coordinates if available, your last known trail marker and your condition. Use a whistle to signal.','撥 119 請求山域救援。若有座標就提供，並說明最後見到的步道里程牌及身體狀況。可吹哨求救。'],
    alt:['A hiker stays beside a trail marker and signals from the same spot.','登山者停留在步道標記旁，從原處求援。'],
    source:['National Park Service of Taiwan','內政部國家公園署','https://www.taiwan.nps.gov.tw/home/en-us/ThemedArticles/31601.html']
  },
  {
    id:'medical', name:['Serious injury or collapse','重傷或失去反應'],
    action:['If someone is unresponsive or struggling to breathe, call 119 now. Tell the dispatcher whether the person is breathing normally.','若有人失去反應或呼吸困難，立即撥 119，告知患者是否正常呼吸。'],
    place:['Check that it is safe to approach. If you cannot reach the person safely, call from a protected spot and tell the dispatcher what is blocking access.','先確認能安全接近。若無法安全靠近，在安全處報案，說明什麼危險阻礙接近傷者。'],
    next:['Follow the dispatcher’s first-aid instructions. If someone else is present, have them meet the ambulance or fetch an AED as directed.','按派遣員指示急救。若還有其他人在場，可請對方引導救護車，或依指示拿取 AED。'],
    alt:['A bystander uses a telephone next to a person on the ground. The number is 119.','一名旁人在倒地者附近以電話撥打 119。'],
    source:['Taipei City Fire Department · Emergency medical services','臺北市政府消防局 · 緊急救護','https://english.119.gov.taipei/News_Content.aspx?n=C9F7F8E163A27202&s=5A443DC022E6D6B5']
  },
  {
    id:'trapped', name:['Trapped after a collapse','倒塌後受困'],
    action:['If you can use your phone, call 119 and say you are trapped. Give your last known address, floor and nearby landmarks.','若可使用手機，撥 119 告知受困。說明最後所在地址、樓層及附近地標。'],
    place:['Signal from your position if debris blocks the way out. Tell rescuers where you are relative to a wall, doorway or room.','若瓦礫阻擋出口，從所在處發出訊號。告知救援人員你靠近哪面牆、哪扇門或哪個房間。'],
    next:['Use a whistle or tap a nearby wall or pipe in a repeated pattern to help rescuers locate you.','可吹哨子，或規律敲擊身邊的牆壁、管線，幫助搜救人員定位。'],
    alt:['A person in a protected gap signals by tapping repeatedly on a nearby surface.','受困者在瓦礫空隙內規律敲擊身邊的物體求援。'],
    source:['Taoyuan Disaster Education Center','桃園市防災教育館','https://tydec.tyfd.gov.tw/EN/Subject/Info/en43']
  },
  {
    id:'lightning', name:['Thunder and lightning','雷雨或閃電'],
    action:['When you hear thunder, leave open ground and water and seek enclosed shelter.','聽到雷聲就離開空曠地和水面，進入可防護的封閉空間。'],
    place:['Enter a substantial enclosed building or a hard-topped enclosed vehicle with the windows shut. Keep away from lone trees and poles.','進入堅固封閉的建物，或車窗關閉的硬頂車輛。遠離孤立大樹及電線桿。'],
    next:['Pause outdoor activity while thunder continues.','雷聲仍持續時，暫停戶外活動。'],
    alt:['Lightning strikes outdoors while a person is sheltered inside an enclosed building.','屋外發生閃電，一人已進入封閉的建築物內。'],
    source:['Central Weather Administration · Weather hazards','中央氣象署 · 天然災害問答','https://www.cwa.gov.tw/Data/service/notice/download/publish_20200310092516.pdf']
  },
  {
    id:'heat', name:['Heat illness','熱傷害'],
    action:['Stop exertion. If the person is confused, collapses or loses consciousness after heat exposure, call 119 immediately and start cooling.','停止活動。若在高溫環境後出現意識混亂、倒下或失去意識，立即撥 119 並開始降溫。'],
    place:['Move out of the heat to a shaded, ventilated place or a cool indoor area if you can do so safely.','在能安全移動的情況下，離開高溫環境，前往陰涼通風處或涼爽室內。'],
    next:['Loosen excess clothing and cool the skin with water and airflow while following the dispatcher’s instructions.','鬆開過多衣物，以水及搧風幫助皮膚降溫，並依派遣員指示行動。'],
    alt:['A person rests in shade while the sun shines outside the sheltered area.','一人在陰涼處休息，遮蔽物外仍有陽光照射。'],
    source:['Ministry of Labor · Heat injury response','勞動部 · 熱傷害應變','https://fw.wda.gov.tw/wda-employer/home/file/2c95efb3928779e6019289f4397d0a12']
  }
];

const ui = {
  en: {choose:'Choose a situation',place:'Where to go', next:'What to do next', source:'Guidance from', call:'Call 119'},
  zh: {choose:'選擇情境',place:'前往哪裡', next:'接下來怎麼做', source:'指引來源', call:'撥打 119'}
};

// Only authored constants enter the markup. Report text and geolocation never
// reach this component. Images, styles and guide selection work without a fetch.
export function mountVisuals(el, lang = 'en', initialHazard = 'earthquake') {
  const zh = lang.startsWith('zh');
  const index = zh ? 1 : 0, t = ui[zh ? 'zh' : 'en'];
  el.innerHTML = `<div class="stack"><label for="visual-hazard">${t.choose}</label><select class="field" id="visual-hazard">${visualGuides.map(g => `<option value="${g.id}">${g.name[index]}</option>`).join('')}</select><article class="card stack" data-guide aria-live="polite" aria-atomic="true"></article></div>`;
  const selector = el.querySelector('select');
  const article = el.querySelector('[data-guide]');
  selector.value = visualGuides.some(g => g.id === initialHazard) ? initialHazard : 'earthquake';
  function render() {
    const guide = visualGuides.find(g => g.id === selector.value) ?? visualGuides[0];
    const references = [guide.source,guide.additional].filter(Boolean);
    article.innerHTML = `<h2>${guide.name[index]}</h2><p><strong>${guide.action[index]}</strong></p>
      <svg viewBox="0 0 300 142" width="100%" style="display:block;max-height:240px;background:#eaf1eb;border-radius:8px" role="img" aria-label="${guide.alt[index]}"><use href="./assets/safety-scenes.svg#${guide.id}" width="300" height="142"></use></svg>
      <section class="stack"><h3>${t.place}</h3><p>${guide.place[index]}</p></section>
      <section class="stack"><h3>${t.next}</h3><p>${guide.next[index]}</p></section>
      <div class="inline"><a class="btn" href="tel:119">${t.call}</a></div>
      <p class="hint">${t.source} · ${references.map(s => `<a href="${s[2]}" target="_blank" rel="noopener noreferrer">${s[index]}</a>`).join(' · ')}</p>`;
  }
  selector.addEventListener('change',render);
  render();
  return () => selector.removeEventListener('change',render);
}
