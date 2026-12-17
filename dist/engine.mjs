// Deterministic and offline. These rules describe the report, never local alert status.
const sources = {
  quake: { title: 'CWA · Earthquake protection', url: 'https://scweb.cwa.gov.tw/zh-tw/page/intro/11' },
  fire: { title: 'Taipei Fire Department · Fire escape', url: 'https://english.119.gov.taipei/News_Content.aspx?n=BC87E8ACAE8723FC&s=9EBCA931E507D57C' },
  medical: { title: 'Taipei Fire Department · Emergency medical services', url: 'https://english.119.gov.taipei/News_Content.aspx?n=C9F7F8E163A27202&s=5A443DC022E6D6B5' },
  bleeding: { title: 'NHS · Cuts and grazes', url: 'https://www.nhs.uk/conditions/Cuts-and-grazes/' },
  rescue: { title: 'Taipei Fire Department · Emergency calls', url: 'https://english.119.gov.taipei/News_Content.aspx?n=5A5095A76D29FF0B&s=577647F7877FD66A' },
  quakeRescue: { title: 'CDC · What to do if trapped after an earthquake', url: 'https://www.cdc.gov/earthquakes/safety/stay-safe-after-an-earthquake.html' },
  police: { title: 'Taipei City Police · Emergency reporting', url: 'https://english.police.gov.taipei/cp.aspx?n=4C927E8874B0DDE8' },
  hike: { title: 'National Park Service of Taiwan · Lost during a hike', url: 'https://www.taiwan.nps.gov.tw/home/en-us/ThemedArticles/31601.html' },
  weather: { title: 'Taiwan Public Safety Guide · Disaster response', url: 'https://prepare.mnd.gov.tw/emergency-responses' },
  flood: { title: 'FEMA · Flood protection', url: 'https://www.ready.gov/sites/default/files/Spring_Flood_Fact_Sheet.pdf' },
  landslide: { title: 'Agriculture Ministry · Debris flow preparedness', url: 'https://246.ardswc.gov.tw/EN/SelfPreparedness/Guide' }
};

const terms = {
  earthquake: /\b(?:earthquakes?|quakes?|aftershocks?|tremors?|(?:ground|building|room|floor|everything|house|walls?) (?:is |are |keeps? )?(?:shaking|shook|moving)|shaking (?:has |just )?stopped)\b|地震|餘震|地面搖晃|房子在搖|搖晃停止/giu,
  fire: /\b(?:fire(?! (?:station|drill|department|extinguisher))|smoke|flames?|burning building)\b|火災|失火|起火|濃煙|冒煙/giu,
  tsunami: /\btsunamis?\b|海嘯/giu,
  flood: /\b(?:flood(?:ing|water|ed|s)?|rising water|water (?:is )?rising|water rushing in)\b|淹水|洪水|溪水暴漲|水位上升/giu,
  landslide: /\b(?:landslides?|mudslides?|rockfalls?|falling rocks|debris flow)\b|土石流|落石|山崩|崩塌/giu,
  typhoon: /\b(?:typhoons?|tropical storm|heavy rain|torrential rain)\b|颱風|豪雨|暴雨/giu,
  medical: /\b(?:injur(?:ed|ies|y)|hurt|bleeding|cut (?:my|her|his|their) (?:leg|arm|hand|foot)|unconscious|unresponsive|chok(?:e|ing)|chest pain|(?:can't|cannot|can not|struggling to) breathe|(?:isn't|not|no) breathing|need an ambulance)\b|受傷|流血|割傷|昏倒|失去意識|胸痛|呼吸困難|不能呼吸|無法呼吸|沒有呼吸|救護車/giu,
  bleeding: /\b(?:bleed(?:ing|s)?|blood (?:is )?(?:flowing|coming)|cut (?:my|her|his|their) (?:leg|arm|hand|foot))\b|流血|出血|割傷/giu,
  trapped: /\b(?:trapped|(?:stuck|buried|pinned) (?:under|beneath)|can't get out|cannot get out)\b|受困|被困|被壓住|無法脫困/giu,
  lost: /\b(?:lost(?! (?:my|a|the) (?:bag|phone|wallet|passport))|off (?:the )?trail|cannot find (?:the |my )?(?:trail|way)|can't find (?:the |my )?(?:trail|way)|stranded)\b|迷路|迷途|找不到路|失去方向/giu,
  distress: /\b(?:afraid|scared|frightened|terrified|panick?ing|panic|anxious|overwhelmed|worried|shaken|distressed|nervous)\b|害怕|恐慌|慌張|焦慮|擔心|緊張|不安/giu,
  family: /\b(?:family|parents?|mom|mum|dad|wife|husband|partner|daughter|son|sister|brother|siblings?)\b|家人|父母|媽媽|爸爸|家屬|親友|哥哥|弟弟|姊姊|姐姐|妹妹/giu,
  connect: /\b(?:contact|call|text|message|reach|separated|missing|find|lost touch|reunite|let .{1,12} know)\b|聯絡|聯繫|聯絡不上|報平安|走散|失聯|傳訊|傳簡訊/iu,
  hiking: /\b(?:hik(?:e|es|er|ing)|trek(?:k?ing)?|mountain|trail|trailhead|peak|national park)\b|登山|健行|步道|山上|爬山/iu,
  update: /\b(?:alerts?|updates?|news|warnings?|forecast|reports?|weather|satellite)\b|警報|警戒|新聞|最新|預報|天氣|衛星|特報/iu,
  prepare: /\b(?:how (?:can|should|do) (?:i|we) prepare|prepar(?:e|ing|ation) for|what (?:if|to do if)|in case of|drill|planning (?:a|my)|what would|predicted|forecast|yesterday|last week|tomorrow|news about)\b|如何準備|如果發生|演習|昨天|明天|上週|預測/iu,
  explicitDanger: /\b(?:right now|on fire|i see smoke|water (?:is )?rising|(?:floor|ground|building) (?:is |keeps )?shaking|i(?:'m| am) trapped)\b|現在正在|正在搖晃|被壓住|水位上升/iu,
  quakeEnded: /\b(?:after (?:an? |the )?(?:earth)?quake|(?:shaking|earthquake|quake|tremor) (?:has |just |is )?(?:stopped|ended|over)|no longer shaking|(?:ground|building|room|floor|everything|house|walls?) shook)\b|地震後|震後|搖晃停止|地震停了/iu,
  quakeActive: /\b(?:still shaking|shaking (?:again|now)|(?:ground|building|house|room|floor) is shaking)\b|仍在搖晃|又開始搖|正在搖晃/iu,
  severeMedical: /\b(?:unconscious|unresponsive|chok(?:e|ing)|chest pain|(?:can't|cannot|can not|struggling to) breathe|(?:isn't|not|no) breathing|(?:heavy|severe|uncontrolled) bleeding|bleeding (?:heavily|badly)|need an ambulance)\b|大量出血|血流不止|昏倒|失去意識|胸痛|呼吸困難|不能呼吸|無法呼吸|沒有呼吸|救護車/giu,
  danger: /\b(?:in (?:immediate )?danger|need rescue|need help now|building (?:is )?collapsing)\b|有立即危險|需要救援|急需救助/giu
};

// Scope negation to the words directly before each match. In particular, keep
// "not breathing" as an affirmative emergency and "not sure if" as uncertainty.
function affirmed(sentence, pattern) {
  return [...sentence.matchAll(pattern)].some(match => {
    const before = sentence.slice(0, match.index).trimEnd();
    return !/(?:\b(?:no|not|without|never|isn't|aren't|wasn't|weren't)(?: (?:a|an|any|currently|actually|feeling|physically|badly|signs? of))?|\bno ?one (?:is|was)|\bnobody (?:is|was)|沒有(?:人)?|並未|並非|不是|沒人|無|不再|不)\s*$/iu.test(before);
  });
}

const names = {
  earthquake: ['Earthquake', '地震'], tsunami: ['Tsunami', '海嘯'], fire: ['Fire or smoke', '火災或濃煙'],
  flood: ['Flooding', '淹水'], landslide: ['Landslide or rockfall', '崩塌或落石'], typhoon: ['Severe weather', '劇烈天氣'],
  medical: ['Injury or medical concern', '傷病'], trapped: ['Entrapment', '受困'], lost_hiker: ['Lost on a trail', '山區迷途'],
  immediate_safety: ['Immediate safety', '立即避險'], official_updates: ['Official updates', '官方資訊'],
  emotional_support: ['Emotional support', '情緒支持'], family_contact: ['Family contact', '聯絡家人'],
  rescue: ['Rescue assistance', '救援協助'], orientation: ['Finding your way', '辨識方向'], clarification: ['More details', '補充情況'],
  immediate: ['Act now', '立即應變'], caution: ['Check your surroundings', '留意周遭'], information: ['Information', '資訊查詢']
};

const advice = {
  quake: ['If shaking is underway indoors, drop, cover your head and neck under a sturdy table if one is close, and hold on until it stops. Outdoors, stay clear of buildings and overhead wires.', '若室內仍在搖晃，立即趴下、掩護頭頸，若旁邊有堅固桌子就躲在桌下並抓穩桌腳。若在室外，遠離建築物及電線。'],
  quakeAfter: ['Once shaking stops, check for injuries and falling debris. Leave a damaged building by stairs when the route is clear. Be ready for aftershocks.', '搖晃停止後，留意傷者與掉落物。若建築物受損且路線暢通，走樓梯離開。留意餘震。'],
  fire: ['If there is smoke or fire in your building, use a clear stairway to leave and close doors behind you. If smoke blocks the way, shelter behind a closed door. Call 119 from a protected spot and give your exact location.', '若建築物內有煙或火，沿無煙的樓梯逃生，並隨手關門。若濃煙封住出口，退至可關門的空間避難。到可安全通話處撥 119，說明確切位置。'],
  tsunami: ['If you are on the coast during a tsunami warning or after strong or prolonged shaking, go inland or uphill as soon as shaking stops. Follow local evacuation signs.', '若在海邊收到海嘯警報，或經歷強烈、長時間搖晃，搖晃一停就往內陸或高處避難，依當地疏散指示行動。'],
  flood: ['If water is rising nearby, move to higher ground or a higher floor by a dry route. Avoid walking or driving through floodwater.', '若附近水位上升，沿未淹水的路線前往高處或較高樓層。請勿涉水或開車穿越淹水路段。'],
  landslide: ['If mud or rocks are moving, leave the channel and move sideways toward stable higher ground. Stay away from streams, drainage channels, bridges and unstable slopes. Follow local evacuation instructions.', '若土石正在移動，離開溪溝，往側面穩固高地避難。遠離溪流、排水溝、橋梁及不穩定邊坡，並遵從地方政府疏散指示。'],
  typhoon: ['During severe weather, shelter indoors away from windows if the building is safe. Follow local evacuation instructions and check CWA warnings before travel.', '劇烈天氣期間，若建築物安全，留在室內並遠離窗戶。遵從當地撤離指示，出門前查看中央氣象署警特報。'],
  medical: ['For a serious injury, difficulty breathing or an unresponsive person, call 119 now. Give the location and follow the dispatcher’s instructions.', '若有人重傷、呼吸困難或失去反應，請立即撥 119，告知位置並依救護派遣員指示行動。'],
  bleeding: ['If bleeding heavily, will not stop, or someone is seriously hurt, call 119. If nothing is stuck in the wound, press firmly with a clean cloth and keep pressure on it. If glass or another object is embedded, leave it in place and press on either side, not on the object.', '若大量出血、血流不止或傷勢嚴重，請撥打 119。若傷口沒有異物，使用乾淨布料持續用力按壓。若玻璃或其他物品嵌在傷口中，請勿拔出，按壓異物兩側，不要壓在異物上。'],
  trapped: ['If you are trapped, call 119 as soon as you can. Give your building, floor or nearest landmark and tell the dispatcher what blocks your exit.', '若受困且能安全通話，請立即撥 119，告知建築物、樓層或附近地標，以及阻礙逃生的情況。'],
  quakeTrapped: ['Protect your head and neck as best you can while the shaking continues. Hold on to any cover you already have.', '搖晃時請盡可能護住頭頸，並抓緊目前的掩護物。'],
  signalRescuers: ['If you cannot get through, text someone your location and ask them to call 119. Tap a wall or pipe or use a whistle so rescuers can find you. Shield your mouth, nose and eyes from dust.', '若電話不通，傳簡訊告知他人你的位置，請他們撥打 119。敲擊牆壁或管線，或吹哨讓救難人員找到你。遮住口鼻和眼睛，避免粉塵。'],
  police: ['If someone is following or threatening you, move to a staffed or busy place if you can do so safely. Call 110 if you need police now. Tell them where you are and what is happening.', '若有人跟蹤或威脅你，在安全情況下前往有工作人員或人多的地方。若需要警方立即協助，撥打 110，告知所在位置及發生的事。'],
  hike: ['If your spot is safe, stop and stay there. Call 119 for mountain rescue and describe your last trail marker or GPS coordinates. Avoid descending into a valley to search for a route.', '若所在位置安全，停下並留在原處。撥 119 請求山域救援，告知最後看見的步道里程牌或 GPS 座標。不要為了找路而下切溪谷。'],
  update: ['Check the issuing agency’s update time and affected area before changing your plans.', '變更行程前，先確認發布機關的更新時間與影響區域。'],
  generic: ['If anyone is in immediate danger or needs urgent medical help, call 119 and describe the location.', '若有人身處危險或急需救護，請撥 119 並清楚說明所在位置。'],
  connect: ['When you can safely use your phone, review a short message for your family and choose what location details to include.', '能安全使用手機時，先檢查給家人的簡訊，再決定是否要附上位置。'],
  orient: ['When you can do so safely, look for a street name, station, or staffed information desk to identify where you are.', '在安全情況下，查看路名、車站名稱，或向服務台確認所在位置。'],
  support: ['That sounds frightening. You can take this one step at a time.', '這種情況可能讓人害怕。你可以一步一步來。'],
  supportActive: ['That sounds frightening. Focus on the first safety step. You can check in with someone when it is safe to use your phone.', '這種情況可能讓人害怕。先專注於第一個避險動作，等能安全使用手機時再向親友報平安。'],
  clarify: ['What is happening where you are now? Is anyone injured, trapped or in immediate danger?', '你所在的地方現在發生什麼事？有人受傷、受困，或正面臨危險嗎？']
};

export function classify(text, lang = 'en', { personalSafety = false } = {}) {
  const language = lang.startsWith('zh') ? 'zh' : 'en';
  const index = language === 'zh' ? 1 : 0;
  const report = String(text ?? '').normalize('NFKC').replace(/[’‘]/g, "'").toLowerCase();
  const clauses = report.split(/[.!?;,。！？；，\n]+|\bbut\b|但是|可是/u).filter(Boolean);
  const has = pattern => clauses.some(clause => affirmed(clause, pattern));
  const hiking = terms.hiking.test(report);
  const ids = ['earthquake','tsunami','fire','flood','landslide','typhoon','medical','trapped'];
  const hazards = ids.filter(id => has(terms[id]));
  if (hiking && has(terms.lost)) hazards.push('lost_hiker');
  const known = id => hazards.includes(id);
  const quakeEnded = terms.quakeEnded.test(report) && !terms.quakeActive.test(report);
  const urgent = personalSafety || clauses.some(clause => {
    const infoQuery = /\b(?:any (?:\w+ ){0,2}(?:news|updates|alerts)|(?:news|updates|forecast) (?:on|about|for)|latest (?:news|updates?|reports?))\b|查詢|最新消息|最新資訊/u.test(clause);
    const currentSevere = /\b(?:i|we|she|he|they|my \w+|someone) (?:am |is |are )?(?:unconscious|unresponsive|(?:can't|cannot) breathe|not breathing|bleeding heavily|trapped)\b|有人受困|我被困|現在呼吸困難/u.test(clause);
    if ((infoQuery || terms.prepare.test(clause)) && !terms.explicitDanger.test(clause) && !currentSevere) return false;
    return affirmed(clause, terms.severeMedical) || affirmed(clause, terms.danger)
      || ['tsunami','fire','flood','landslide','trapped'].some(id => affirmed(clause, terms[id]))
      || (affirmed(clause, terms.earthquake) && !quakeEnded)
      || (hiking && affirmed(clause, terms.lost));
  });
  const declinesContact = /\b(?:don't|do not|never) (?:want to )?(?:contact|call|text|message|reach)|(?:不要|不想|不需)(?:聯絡|聯繫|傳訊|通知)/u.test(report);
  const familyContact = has(terms.family) && terms.connect.test(report) && !declinesContact;
  const distress = has(terms.distress);
  const updates = terms.update.test(report) || terms.prepare.test(report);
  const unknown = !personalSafety && !hazards.length && !familyContact && !updates && !has(terms.lost);
  const urgency = urgent ? 'immediate' : (updates && !distress && !known('medical') ? 'information' : 'caution');
  const needs = [];
  if (urgent) needs.push('immediate_safety');
  if (known('medical') || known('trapped') || known('lost_hiker') || has(terms.danger)) needs.push('rescue');
  if (has(terms.lost)) needs.push('orientation');
  if (updates) needs.push('official_updates');
  if (distress) needs.push('emotional_support');
  if (familyContact) needs.push('family_contact');
  if (unknown) needs.push('clarification');

  const steps = [], citations = new Set();
  function add(key, citation) {
    steps.push(advice[key][index]);
    if (citation) citations.add(citation);
  }
  if (known('earthquake') && !quakeEnded) add(known('trapped') ? 'quakeTrapped' : 'quake','quake');
  if (known('fire')) add('fire','fire');
  if (known('tsunami') || (known('earthquake') && /\b(coast|beach|shore|seaside)\b|海岸|海邊/u.test(report))) add('tsunami','weather');
  if (known('medical')) {
    if (has(terms.bleeding)) add('bleeding','bleeding');
    else add('medical','medical');
  }
  if (personalSafety) add('police','police');
  if (known('flood')) add('flood','flood');
  if (known('landslide')) add('landslide','landslide');
  if (known('trapped')) {
    add('trapped','rescue');
    if (known('earthquake')) add('signalRescuers','quakeRescue');
  }
  if (known('lost_hiker')) add('hike','hike');
  if (urgent && !steps.length) add('generic','rescue');
  if (known('earthquake') && !known('trapped')) add('quakeAfter','quake');
  if (known('typhoon') && !['tsunami','fire','flood','landslide'].some(known)) add('typhoon','weather');
  if (updates) add('update');
  if (has(terms.lost) && !hiking) add('orient');
  if (familyContact) add('connect');
  if (!steps.length) add('generic','rescue');
  return {
    version: '1.0', language, hazards, needs, urgency, steps,
    support: distress ? advice[urgent ? 'supportActive' : 'support'][index] : '',
    clarification: unknown ? advice.clarify[index] : null,
    sources: [...citations].map(key => ({ ...sources[key] })),
    labels: { hazards: hazards.map(id => names[id][index]), needs: needs.map(id => names[id][index]), urgency: names[urgency][index] }
  };
}
