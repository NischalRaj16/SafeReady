import { classify } from './engine.mjs';
import { mountConnect, mountVoice, canSpeak, speakGuidance, stopGuidance } from './connect.mjs';
import { mountUpdates,mountAlertWatch } from './updates.mjs';
import { mountAssistant,prepareTranslation } from './assistant-tools.mjs';
import { mountVisuals } from './visuals.mjs';
import { enableScreenLanguages } from './screen-language.mjs';
import { mountShelters } from './shelters.mjs';
import { icon } from './icons.mjs';
import { quickSituations,applyQuickVietnamese } from './quick.mjs';
import { mountFirstAid } from './firstaid.mjs';
import { mountLocalBridge } from './local-bridge.mjs';
import { mountAreaAlerts, mountTriage, mountSafePlaces } from './disaster-flow.mjs';
import { mountCatResponse } from './cat-response.mjs';
import { mountAccount } from './account.mjs';
import { mountProfile } from './profile.mjs';
import { mountWeather,mountHomeWeather } from './weather.mjs';
import { mountExplore, loadAtlas, loadOfficial, readCity, weatherFor } from './explore.mjs';
import { mountChat, takeHandoff, detectMood } from './captain-chat.mjs';
import { mountWellness, saveMoodEntry } from './wellness.mjs';
import { streamAiChat } from './ai-stream.mjs';
import { reachable, probeReachable } from './reachable.mjs';

const copy = {
  en: {
    guide:'Field guide', updates:'Situation updates', connect:'Connect', shelters:'Shelter directory',
    emergency:'Call 119', skip:'Skip to content', region:'Taiwan · 臺灣', headline:'Emergency field guide',
    intro:'Get safety steps for your situation, check official updates, and reach the people who matter.',
    flow:'Understand · Calm · Guide · Connect', form:'What’s happening?', explain:'Type in English or Traditional Chinese, then select Get guidance. Voice input needs browser microphone support.',
    example:'For example, “The building shook and I can’t reach my family.”', quick:'Try a situation', chips:['Earthquake','Flooding','Lost on trail'],
    samples:['The building shook so hard, I’m really scared, and I can’t reach my brother.','The street is flooding and water is rising around me.','I am hiking alone and lost on a trail. I need help finding my location.'],
    go:'Get guidance', privacy:'Safety steps run on this device. SafeReady may check English reports for emotional tone.', blank:'Describe your situation or choose an example.',
    numbers:'Emergency contacts', rescue:'Fire, ambulance & rescue', police:'Police assistance', dialer:'Opens your phone’s dialer.',
    updatesDesc:'Check reports from official sources.', shelterDesc:'Find listed earthquake shelters offline.',
    edit:'Edit my description', guidance:'Your guidance', heard:'What SafeReady understood', read:'Read aloud', silence:'Stop reading',
    sources:'Guidance sources', family:'Prepare a family message', calm:'Take a moment', calmStart:'I’m out of immediate danger. Start grounding.',
    grounding:'Feel your feet on the ground. If comfortable, breathe in gently for 4 counts and out for 6. Repeat at your own pace.',
    feeling:'How are you feeling now?', steadier:'Steadier', afraid:'Still frightened', steadyReply:'Take the next step at your own pace.', afraidReply:'Take one step at a time. You can ask someone you trust to stay on the phone with you.',
    checklist:'Safety steps', unknown:'More detail needed', offline:'Offline guide ready', offlineNow:'Offline · saved guide', session:'Local session', offlineOnly:'Offline', limited:'Offline saving unavailable',
    toolIntro:'Review a family message, use your location, or open an emergency number.', updateIntro:'Check the publisher, issue time, and coverage of each report.',
    shelterIntro:'Search a saved Taiwan Fire Agency directory of earthquake shelter sites.', back:'Back to field guide', reviewed:'Saved guidance', nav:'Main navigation'
  },
  zh: {
    guide:'安全指南',updates:'災情資訊',connect:'聯絡',shelters:'避難處所',emergency:'撥打 119',skip:'跳到主要內容',region:'臺灣 · Taiwan',headline:'緊急應變指南',
    intro:'取得適合目前情況的安全步驟、查閱官方資訊，並聯絡你在乎的人。',flow:'理解 · 安定 · 指引 · 聯繫',
    form:'發生了什麼事？',explain:'請以英文或繁體中文輸入，再點選「取得指引」。語音輸入需瀏覽器支援麥克風。',example:'例如：「剛剛房子在搖，我聯絡不上家人。」',quick:'試用情境',chips:['地震','淹水','登山迷路'],
    samples:['剛才發生地震，現在停止搖晃了。我很害怕，聯絡不上弟弟。','街道正在淹水，身邊的水位持續上升。','我獨自登山，在步道上迷路了，需要協助定位。'],
    go:'取得指引',privacy:'輸入的描述只留在此裝置。',blank:'請描述情況，或選擇一個範例。',
    numbers:'緊急聯絡電話',rescue:'消防、救護與救援',police:'警察協助',dialer:'點選後開啟手機撥號介面。',
    updatesDesc:'查閱官方機構發布的資訊。',shelterDesc:'離線查詢地震避難收容處所。',edit:'修改我的描述',guidance:'你的應變指引',heard:'系統理解的情況',read:'朗讀',silence:'停止朗讀',
    sources:'指引來源',family:'準備家人簡訊',calm:'安定一下',calmStart:'我已脫離眼前危險，開始安定練習。',grounding:'感受雙腳接觸地面。如果感覺舒服，輕輕吸氣數 4 下，吐氣數 6 下，按自己的步調重複。',
    feeling:'你現在感覺如何？',steadier:'比較平靜',afraid:'還是很害怕',steadyReply:'按自己的步調進行下一步。',afraidReply:'一次做一件事。你可以請信任的人在電話中陪伴你。',
    checklist:'安全步驟',unknown:'需要更多資訊',offline:'離線指南已就緒',offlineNow:'離線 · 已儲存指南',session:'本機工作階段',offlineOnly:'離線',limited:'無法儲存離線指南',
    toolIntro:'檢查給家人的簡訊、使用定位，或開啟緊急電話。',updateIntro:'查看各則資訊的發布單位、發布時間和適用地區。',shelterIntro:'查詢已儲存的消防署地震避難收容處所名錄。',
    back:'返回安全指南',reviewed:'已儲存指引',nav:'主要導覽'
  }
};
copy.vi={...copy.en,guide:'Hướng dẫn',updates:'Tin tình hình',connect:'Liên hệ',shelters:'Nơi sơ tán',emergency:'Gọi 119',skip:'Đến nội dung',headline:'Hướng dẫn khẩn cấp',intro:'Xem các bước an toàn, kiểm tra tin chính thức và liên hệ người thân.',flow:'Hiểu · Bình tĩnh · Hướng dẫn · Liên hệ',form:'Chuyện gì đang xảy ra?',explain:'Mô tả điều bạn thấy hoặc sự giúp đỡ bạn cần.',example:'Ví dụ: Tòa nhà đang rung và tôi không liên lạc được với gia đình.',quick:'Chọn tình huống',go:'Nhận hướng dẫn',privacy:'Mô tả nhập vào được giữ trên thiết bị.',blank:'Hãy mô tả tình huống hoặc chọn một tình huống.',numbers:'Số khẩn cấp',rescue:'Cứu hỏa, cấp cứu và cứu hộ',police:'Cảnh sát',dialer:'Mở ứng dụng gọi điện.',edit:'Sửa mô tả',guidance:'Hướng dẫn an toàn',heard:'SafeReady hiểu rằng',read:'Đọc to',silence:'Dừng đọc',sources:'Nguồn hướng dẫn',family:'Soạn tin cho gia đình',calm:'Bình tĩnh lại',calmStart:'Tôi đã thoát khỏi nguy hiểm trước mắt. Bắt đầu.',grounding:'Cảm nhận bàn chân trên mặt đất. Nếu thấy thoải mái, hít vào nhẹ nhàng trong 4 nhịp và thở ra trong 6 nhịp. Lặp lại theo nhịp của bạn.',feeling:'Bây giờ bạn cảm thấy thế nào?',steadier:'Bình tĩnh hơn',afraid:'Vẫn còn sợ',steadyReply:'Hãy thực hiện bước tiếp theo theo nhịp của bạn.',afraidReply:'Hãy làm từng bước. Bạn có thể nhờ người tin cậy ở bên qua điện thoại.',checklist:'Các bước an toàn',unknown:'Cần thêm thông tin',offline:'Hướng dẫn ngoại tuyến đã sẵn sàng',offlineNow:'Ngoại tuyến · hướng dẫn đã lưu',back:'Trở về hướng dẫn',nav:'Điều hướng chính'};
const $ = selector => document.querySelector(selector);
let lang = 'en';
try { localStorage.setItem('sr-language', 'en'); } catch {}
let draft = '', result = null, dispose = () => {}, cleanupResult = () => {}, emotionSequence = 0, detectedEmotion='';
let activeQuick=null;
let translatedDraft, reminderAt=0, reminderTimer;
let offlineReady = false, offlineFailed = false;
const extra={visuals:['Illustrated safety guides','圖解避難指南'],missions:['Embassies & representative offices','外國駐臺機構'],translate:['Translator','翻譯'],support:['Emotional support','情緒支持']};
for(const [id,names] of Object.entries(extra)){copy.en[id]=names[0];copy.zh[id]=names[1];}
Object.assign(copy.vi,{visuals:'Hướng dẫn bằng hình',missions:'Văn phòng đại diện',translate:'Phiên dịch',support:'Hỗ trợ tinh thần'});
copy.en.firstaid='First aid and phrases';copy.zh.firstaid='急救與求助語句';copy.vi.firstaid='Sơ cứu và câu nói khẩn cấp';
copy.en.bridge='Talk with a local';copy.zh.bridge='與當地人溝通';copy.vi.bridge='Nói chuyện với người địa phương';
copy.en.bridgeIntro='Share this screen with someone nearby and find out why people are asking you to do something.';copy.zh.bridgeIntro='與身旁的人共用此畫面，並了解對方為什麼這樣說。';copy.vi.bridgeIntro='Dùng chung màn hình với người bên cạnh và hiểu vì sao họ yêu cầu như vậy.';
copy.en.account='Account';copy.zh.account='帳戶';copy.vi.account='Tài khoản';
copy.en.profile='My profile';copy.zh.profile='我的資料';copy.vi.profile='Hồ sơ của tôi';
copy.en.maps='Taiwan map';copy.zh.maps='臺灣地圖';copy.vi.maps='Bản đồ Đài Loan';
copy.en.wellness='Wellness tracker';
Object.assign(copy.en,{home:'Home',explore:'Explore Taiwan',catHello:'Hi, I’m Captain Cat.',catQuestion:'How can I help you today?',feelGood:'I feel good',needHelp:'I need help',feelGoodHint:'Check the weather and explore Taiwan.',needHelpHint:'Get practical disaster guidance and support.',catReply:'Captain Cat · Your safety guide',exploreIntro:'Start with current weather. Check official warnings before any trip.'});
Object.assign(copy.zh,{home:'首頁',explore:'探索臺灣',catHello:'嗨，我是貓隊長。',catQuestion:'今天需要什麼協助？',feelGood:'我很好',needHelp:'我需要幫忙',feelGoodHint:'查看天氣並探索臺灣。',needHelpHint:'取得災害應變指引與支持。',catReply:'貓隊長 · 安全指引',exploreIntro:'先查看目前天氣。出行前請確認官方警特報。'});
Object.assign(copy.vi,{home:'Trang chủ',explore:'Khám phá Đài Loan',catHello:'Xin chào, tôi là Captain Cat.',catQuestion:'Hôm nay tôi có thể giúp gì?',feelGood:'Tôi ổn',needHelp:'Tôi cần giúp đỡ',feelGoodHint:'Xem thời tiết và khám phá Đài Loan.',needHelpHint:'Nhận hướng dẫn và hỗ trợ khi có thiên tai.',catReply:'Captain Cat · Hướng dẫn an toàn',exploreIntro:'Bắt đầu với thời tiết hiện tại. Kiểm tra cảnh báo chính thức trước chuyến đi.'});
Object.assign(copy.en,{moreSituations:'More situations',moreTools:'More tools',quick:'Choose a situation',explain:'Describe what is happening, or choose a situation below.'});
Object.assign(copy.zh,{moreSituations:'更多情境',moreTools:'更多工具',quick:'選擇情境',explain:'請描述目前情況，或選擇下方情境。'});
Object.assign(copy.vi,{moreSituations:'Thêm tình huống',moreTools:'Thêm công cụ',quick:'Chọn tình huống',explain:'Mô tả tình huống hoặc chọn một trường hợp bên dưới.'});
const routes = ['home','explore','wellness','guide','updates','connect','shelters','maps','firstaid','bridge','account','profile',...Object.keys(extra)];
let stopWatch=()=>{},popupDispose=()=>{},watchLanguage='',profile='';
let stopArea=()=>{},triage=null;
const route = () => routes.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function status() {
  const t=copy[lang];
  $('#offline-state').textContent = offlineReady ? (navigator.onLine ? t.offline : t.offlineNow) : (navigator.onLine ? (offlineFailed ? t.limited : t.session) : t.offlineOnly);
}
function render() {
  dispose(); cleanupResult(); popupDispose(); stopGuidance(); dispose=()=>{}; cleanupResult=()=>{};
  const page=route(), t=copy[lang], main=$('#main');
  // The help page mounts the chat inline, so its floating twin must not also be there.
  // Marking the route on <body> and letting CSS hide it, rather than looking the button up:
  // the button is mounted into #cat-popup-root after this runs, so a lookup here finds
  // nothing on first load - which is exactly what happened.
  document.body.dataset.route=page;
  if(watchLanguage!==lang){stopWatch();stopWatch=mountAlertWatch($('#alert-watch'),lang)||(()=>{});stopArea();stopArea=mountAreaAlerts($('#area-alerts'),lang);watchLanguage=lang;}
  document.documentElement.lang=lang==='zh'?'zh-Hant':lang;
  $('#screen-languages').hidden=true;
  document.title='SafeReady Taiwan · '+t[page];
  $('#nav').setAttribute('aria-label',t.nav);
  $('#nav').innerHTML=['home','wellness','guide','maps'].map((key,i)=>`<a href="#${key}" ${key===page?'aria-current="page"':''}>${icon(['house','heart','book','pin'][i])}${key==='guide'?t.needHelp:t[key]}</a>`).join('');
  $('#mobile-nav').innerHTML=[['home','house',t.home],['maps','pin',t.maps],['guide','shield',t.needHelp],['profile','contacts',t.profile]].map(([key,glyph,label])=>`<a href="#${key}" ${key===page?'aria-current="page"':''}>${icon(glyph)}<span>${label}</span></a>`).join('');
  $('#language').hidden=true;
  const dark=document.documentElement.dataset.theme==='dark';
  $('#theme').textContent=dark?'Light':'Dark';
  $('#theme').setAttribute('aria-pressed',String(dark));
  $('#theme').setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');
  $('#call').innerHTML=icon('phone')+t.emergency; $('#skip').textContent=t.skip; status();renderReminder();
  if (page==='home') return showHome(main,t);
  if (page==='explore') return showExplore(main,t);
  if (page==='guide') return showGuide(main,t);
  const intro={bridge:t.bridgeIntro,wellness:'Track your daily mood, helpful habits, and 7-day wellbeing trend privately on this device.',connect:t.toolIntro,updates:t.updateIntro,shelters:t.shelterIntro,maps:lang==='zh'?'線上查看街道、步道與避難處所，並預先儲存離線區域。':lang==='vi'?'Xem đường phố, đường mòn và nơi trú ẩn; lưu khu vực để dùng ngoại tuyến.':'Explore streets, trails and shelters online; save areas for offline use.'}[page];
  main.innerHTML=`<section class="page-heading"><a class="back" href="#home">${t.home}</a><h1>${t[page]}</h1><p>${intro||''}</p></section><div id="feature"></div>`;
  if(page==='wellness'){dispose=mountWellness($('#feature'));return;}
  if(page==='missions'){
    const host=$('#feature');host.textContent=lang==='zh'?'正在載入名錄…':'Loading directory…';
    import('./missions.mjs').then(({mountMissions})=>{if(host.isConnected)dispose=mountMissions(host,lang)||(()=>{});})
      .catch(()=>{host.innerHTML='<a href="https://en.mofa.gov.tw/">Ministry of Foreign Affairs · 外交部</a>';});
    return;
  }
  if(page==='firstaid'){dispose=mountFirstAid($('#feature'),lang);return;}
  if(page==='bridge'){dispose=mountLocalBridge($('#feature'),lang);return;}
  if(page==='maps'){
    const host=$('#feature');host.textContent=lang==='zh'?'正在載入地圖…':'Loading map…';
    import('./maps.mjs').then(({mountMaps})=>{if(host.isConnected)dispose=mountMaps(host,lang)||(()=>{});}).catch(()=>{host.innerHTML=`<section class="card stack"><h2>${lang==='zh'?'地圖暫時無法使用':'Map unavailable'}</h2><p>${lang==='zh'?'可重試或查看已儲存的避難處所名錄。':'Retry or open the saved shelter directory.'}</p><div class="inline"><button class="btn" id="map-retry" type="button">${lang==='zh'?'重試':'Retry'}</button><a class="btn" href="#shelters">${t.shelters}</a></div></section>`;host.querySelector('#map-retry').onclick=()=>render();});
    return;
  }
  if(page==='account'){dispose=mountAccount($('#feature'),lang);return;}
  if(page==='profile'){dispose=mountProfile($('#feature'),lang);return;}
  if(extra[page]){dispose=(page==='visuals'?mountVisuals($('#feature'),lang,result?.hazards?.[0]):mountAssistant($('#feature'),lang,page))||(()=>{});return;}
  dispose=page==='updates'?mountUpdates($('#feature'),lang):page==='connect'?mountConnect($('#feature'),lang,result??undefined,translatedDraft):mountShelters($('#feature'),lang);
  translatedDraft=undefined;
  if(typeof dispose!=='function') dispose=()=>{};
}
function showHome(main,t){
  const quickMoods=[['😮‍💨 Anxious','I feel anxious','anxious'],['💓 Panic','I am having a panic attack','panic'],['😤 Stressed','I feel stressed and overwhelmed','stressed'],['💢 Angry','I feel angry and frustrated','angry'],['🌧️ Sad','I feel sad and depressed','sad']];
  main.innerHTML=`<section class="home-dashboard" aria-labelledby="welcome-title"><div class="home-top"><div class="home-cat-card"><picture class="home-cat-art"><source media="(prefers-reduced-motion: reduce)" srcset="./assets/captain-cat-3d.png"><img src="./assets/captain-cat-hello.gif" alt="Captain Cat waves hello" width="150" height="200"></picture><div><p class="welcome-kicker">Mental Health &amp; Safety · Taiwan</p><h1 id="welcome-title">${t.catHello}</h1><p>Your calm mental health companion. Talk anytime when you feel anxious, stressed, panicking, angry, or down.</p><button type="button" class="btn btn-primary home-chat-cta" id="home-open-chat">${icon('message')} Talk to Captain Cat</button><div class="home-moods" aria-label="Quick mental health check-in">${quickMoods.map(([label,msg,id])=>`<button type="button" class="chip home-mood-chip" data-mood-ask="${esc(msg)}" data-mood-id="${id}">${label}</button>`).join('')}</div></div></div><div id="home-weather" class="home-weather" role="status"></div></div><div class="home-actions"><h2>How can I help today?</h2><div class="welcome-choices"><a class="choice good" href="#explore"><span class="choice-icon">${icon('compass')}</span><span class="choice-copy"><strong>${t.feelGood}</strong><span>Weather, calming places &amp; gentle day plans.</span></span>${icon('chevron')}</a><a class="choice help" href="#guide"><span class="choice-icon">${icon('shield')}</span><span class="choice-copy"><strong>${t.needHelp}</strong><span>Emergency steps, shelters &amp; urgent guidance.</span></span>${icon('chevron')}</a></div><div class="home-shortcuts"><a href="#wellness"><span>${icon('heart')}</span><strong>Wellness tracker</strong><small>Mood history &amp; check-in</small></a><a href="#maps"><span>${icon('pin')}</span><strong>${t.maps}</strong><small>Save an area offline</small></a><a href="#updates"><span>${icon('radio')}</span><strong>${t.updates}</strong><small>Official sources</small></a><a href="#shelters"><span>${icon('shield')}</span><strong>Shelters</strong><small>4,339 Taiwan sites</small></a></div><div class="home-contact-tiers"><p class="tier-label">24/7 Mental health &amp; crisis support</p><p class="support-numbers"><a href="tel:1925">Peace of Mind <strong>1925</strong></a><a href="tel:1995">Lifeline <strong>1995</strong></a><a href="tel:1980">Teacher Chang <strong>1980</strong></a></p><p class="tier-label">Emergency rescue</p><p class="welcome-emergency"><a href="tel:119">${t.rescue} <strong>119</strong></a><a href="tel:110">${t.police} <strong>110</strong></a><a href="tel:1990">Foreigners <strong>1990</strong></a></p></div></div></section>`;
  dispose=mountHomeWeather($('#home-weather'),lang);
  const openChat=$('#home-open-chat');
  if(openChat)openChat.onclick=()=>window.__openCaptainChat?.();
  main.querySelectorAll('.home-mood-chip').forEach(btn=>{
    btn.onclick=()=>{if(btn.dataset.moodId)saveMoodEntry({mood:btn.dataset.moodId});window.__openCaptainChat?.(btn.dataset.moodAsk);};
  });
}
function showExplore(main,t){
  main.innerHTML=`<section class="page-heading explore-heading"><a class="back" href="#home">${t.home}</a><h1>${t.explore}</h1><p>${t.exploreIntro}</p></section><div id="explore-feature"></div>`;
  dispose=mountExplore($('#explore-feature'),'en')||(()=>{});
}
function showGuide(main,t) {
  main.innerHTML=`<section class="guide-urgent"><div><strong>${lang==='zh'?'需要緊急救援？':lang==='vi'?'Cần cứu hộ khẩn cấp?':'Need urgent rescue?'}</strong><span>${lang==='zh'?'先遠離眼前危險。警察撥 110。':lang==='vi'?'Rời khỏi nguy hiểm nếu an toàn. Cảnh sát 110.':'Move away from immediate danger if safe. Police 110.'}</span></div><a href="tel:119">${t.emergency}</a></section><section class="hero">
    <div class="hero-map" aria-hidden="true"></div><div class="hero-copy">
    <div class="region">${icon('pin')}${t.region}</div><h1>${lang==='zh'?'告訴我發生了什麼事':lang==='vi'?'Hãy kể chuyện gì đã xảy ra':'Tell me what happened'}</h1><p>${lang==='zh'?'先取得安全步驟，再詢問貓隊長。':lang==='vi'?'Xem các bước an toàn trước, sau đó hỏi Captain Cat.':'Get safety steps first, then ask Captain Cat.'}</p>
    <div class="flow"><span></span>${t.flow}</div></div></section>
    <div class="layout"><div class="primary"><section class="card input-card">
      <div class="form-heading"><span class="tile">${icon('message')}</span><h2><label for="situation">${t.form}</label></h2></div>
      <p id="input-help">${t.explain}</p>
      <form id="situation-form"><textarea id="situation" maxlength="2000" rows="3" aria-describedby="input-help" placeholder="${t.example}"></textarea>
      <div id="voice"></div><p class="error" id="validation" role="alert"></p>
      <div class="input-bottom"><button class="btn btn-primary" type="submit">${icon('compass')}${t.go}</button><small>${icon('lock')}${t.privacy}</small></div>
      <div class="samples"><span>${t.quick}</span>${quickSituations.slice(0,3).map((q,i)=>`<button class="chip" type="button" data-sample="${i}">${esc(q.label[lang==='zh'?1:lang==='vi'?2:0])}</button>`).join('')}</div><details class="more-situations"><summary>${t.moreSituations}</summary><div class="samples">${quickSituations.slice(3).map((q,i)=>`<button class="chip" type="button" data-sample="${i+3}">${esc(q.label[lang==='zh'?1:lang==='vi'?2:0])}</button>`).join('')}</div></details>
      </form></section><div id="result"></div>
      <section class="card" id="guide-chat"></section></div>
    <aside><section class="card contacts-card"><div class="form-heading"><span class="tile amber">${icon('phone')}</span><h2>${t.numbers}</h2></div>
      ${[[119,t.rescue,'plus'],[110,t.police,'badge']].map(([n,label,i])=>`<a class="number-row" href="tel:${n}"><span class="number-icon">${icon(i)}</span><span>${label}</span><strong>${n}</strong></a>`).join('')}
      <small>${t.dialer}</small></section><section class="card panic-autocall" id="urgent-contact"></section>
      <div class="card resource-card">${resource('updates','radio',t.updates,t.updatesDesc)}${resource('maps','pin',t.maps,lang==='zh'?'街道、步道、避難處所與離線地圖。':lang==='vi'?'Đường phố, đường mòn, nơi trú ẩn và bản đồ ngoại tuyến.':'Streets, trails, shelters and offline areas.')}${resource('shelters','house',t.shelters,t.shelterDesc)}${resource('firstaid','plus',t.firstaid,'')}${resource('bridge','message',t.bridge,'')}</div>
      <details class="card more-tools"><summary>${t.moreTools}</summary><div class="resource-card">${resource('account','contacts',t.account,'')}${resource('profile','contacts',t.profile,'')}${Object.keys(extra).map((k,i)=>resource(k,['book','contacts','globe','message'][i],t[k],'')).join('')}</div><div class="role-option"><label>${lang==='zh'?'在臺身分':'I’m in Taiwan as'} <select id="role"></select></label><p class="hint" id="role-help"></p></div></details>
    </aside></div>`;
  const roles=[['Choose (optional)','選填',''],['Tourist / first-time visitor','旅客','missions'],['International student','國際學生','missions'],['Solo traveler','獨旅者','connect'],['Resident','居民','updates'],['Hiker','登山者','visuals']];
  const select=$('#role');roles.forEach(([en,cn],i)=>select.add(new Option(lang==='zh'?cn:en,String(i))));
  select.value=profile||'0';select.onchange=()=>{profile=select.value;const k=roles[Number(profile)][2];$('#role-help').innerHTML=k?`<a href="#${k}">${t[k]}</a>`:'';};select.onchange();
  const input=$('#situation');input.value=activeQuick?activeQuick.label[lang==='zh'?1:lang==='vi'?2:0]:draft;
  input.addEventListener('input',()=>{emotionSequence++;draft=input.value; activeQuick=null; result=null; detectedEmotion=''; $('#validation').textContent=''; cleanupResult(); cleanupResult=()=>{}; stopGuidance(); $('#result').replaceChildren();});
  const stopVoice=mountVoice($('#voice'),input,lang);
  const stopDialer=mountTrustedDialer($('#urgent-contact'));
  // The same Captain Cat panel the "I feel good" page mounts, now on this page too. It sits
  // below the form and the safety steps on purpose: the steps are saved guidance and must
  // never wait on a model. Everything the panel brings with it - the four providers, voice,
  // the urgency question, the danger handoff and the crisis answer - comes along unchanged.
  let stopGuideChat=()=>{};
  const chatHost=$('#guide-chat');
  if(chatHost)stopGuideChat=mountChat(chatHost,lang,async()=>{
    const atlas=await loadAtlas();
    const city=atlas.cities.find(item=>item.id===readCity())||atlas.cities[0];
    return {rows:loadOfficial().catch(()=>({rows:[]})),picks:atlas.places,from:city,cityName:city.name[0],located:false,day:null,
      forecast:(request,options)=>weatherFor(atlas,city,request,options)};
  });
  dispose=()=>{stopVoice();stopDialer();stopGuideChat();};
  $('#situation-form').addEventListener('submit',e=>{e.preventDefault(); draft=activeQuick?activeQuick.input:input.value.trim(); if(!draft){$('#validation').textContent=t.blank; input.focus();return;} result=classify(draft,lang);if(lang==='vi'&&activeQuick)result=applyQuickVietnamese(result,activeQuick);showResult(true);});
  if(lang==='vi'){const notice=document.createElement('p');notice.className='hint';notice.textContent='Chọn tình huống để nhận hướng dẫn tiếng Việt ngoại tuyến. Nhập tự do hiện được nhận diện bằng tiếng Anh hoặc tiếng Trung.';$('#voice').after(notice);}
  document.querySelectorAll('[data-sample]').forEach(button=>button.onclick=()=>{
    const q=quickSituations[Number(button.dataset.sample)]; input.value=q.label[lang==='zh'?1:lang==='vi'?2:0];input.dispatchEvent(new Event('input'));draft=q.input;activeQuick=q;
    result=classify(q.input,lang);if(lang==='vi')result=applyQuickVietnamese(result,q);showResult(true);
  });
  const handoff=takeHandoff();
  if(handoff){
    activeQuick=null;
    draft=handoff.text||handoff.input||'';
    input.value=draft;
    result=classify(handoff.input||draft,lang,{personalSafety:handoff.kind==='personal'});
    main.querySelector('.hero').hidden=true;
    const resultHost=$('#result');
    resultHost.dataset.handoff='true';
    resultHost.parentElement.prepend(resultHost);
    showResult(true);
  }else if(result) showResult(false);
}
function resource(page,i,title,subtitle) {
  return `<a class="resource" href="#${page}"><span class="tile">${icon(i)}</span><span><strong>${title}</strong><small>${subtitle}</small></span>${icon('chevron')}</a>`;
}
function showResult(focus) {
  cleanupResult();stopGuidance();
  const t=copy[lang], r=result, el=$('#result'), urgent=r.urgency==='immediate';
  const police=r.sources.some(source=>source.url.startsWith('https://english.police.gov.taipei/'));
  const tags=[...r.labels.hazards,...r.labels.needs];
  const support=`<section class="support"><h3>${t.calm}</h3><p>${esc(r.support)}</p>
    <button class="btn" type="button" id="ground">${t.calmStart}</button><p id="ground-text" role="status"></p></section>`;
  const checks=`<section class="guidance-steps"><h3>${lang==='zh'?'現在該做什麼':lang==='vi'?'Làm ngay bây giờ':'Do this now'}</h3><ol class="steps">${r.steps.map(s=>`<li><label><input type="checkbox"><span>${esc(s)}</span></label></li>`).join('')}</ol></section>`;
  const soloTip=profile==='3' ? (lang==='zh'?'獨自旅行時，能安全使用手機再向信任的人告知地點。':lang==='vi'?'Khi đi một mình, hãy cho người tin cậy biết vị trí khi bạn có thể dùng điện thoại an toàn.':'When traveling alone, tell someone you trust where you are when it is safe to use your phone.'):'';
  el.innerHTML=`<article class="card result-card ${urgent?'urgent':''}"><div class="cat-reply"><img src="./assets/captain-cat-happy.png" alt="" width="64" height="64"><strong>${t.catReply}</strong></div><section id="cat-response" aria-live="polite"></section><div class="inline"><span class="tile">${icon('list')}</span><h2 id="result-heading" tabindex="-1">${t.guidance}</h2></div><strong class="urgency">${esc(r.labels.urgency)}</strong>
    <div class="reading"><h3>${t.heard}</h3><div class="tags">${(tags.length?tags:[t.unknown]).map(s=>`<span>${esc(s)}</span>`).join('')}</div>
    <button id="edit" class="text-btn">${t.edit}</button></div>${r.clarification?`<p>${esc(r.clarification)}</p>`:''}
    ${urgent?`<div class="inline">${police?`<a class="btn help-btn" href="tel:110">${esc(t.police)} · 110</a>`:`<a class="btn help-btn" href="tel:119">${esc(t.emergency)}</a>`}</div>`:''}<div id="triage"></div>${checks}${support}<section id="safe-places"></section>
    <section class="emotion-result" id="emotion-result" aria-live="polite"></section>
    <section class="cat-chat stack"><h3>${lang==='zh'?'詢問這些步驟':lang==='vi'?'Hỏi về các bước này':'Ask about these steps'}</h3><p class="hint">${lang==='zh'?'可以詢問上述步驟。AI 回覆可能出錯；緊急時請先遵照安全步驟並撥打 119。':lang==='vi'?'Hỏi về các bước ở trên. Câu trả lời AI có thể sai; khi khẩn cấp, làm theo các bước an toàn và gọi 119.':'Ask about the steps above. AI can be wrong; in immediate danger follow the safety steps and call 119.'}</p><label for="cat-question">${lang==='zh'?'你的問題':lang==='vi'?'Câu hỏi của bạn':'Your question'}</label><textarea id="cat-question" maxlength="1000" rows="2" placeholder="${lang==='zh'?'下一步該做什麼？':lang==='vi'?'Tôi nên làm gì tiếp theo?':'What should I do next?'}"></textarea><div id="cat-voice"></div><div class="inline"><label>${lang==='zh'?'AI 服務':lang==='vi'?'Dịch vụ AI':'AI service'} <select id="cat-provider"><option value="basic">${lang==='zh'?'離線 · 已儲存指引':lang==='vi'?'Ngoại tuyến · Hướng dẫn đã lưu':'Offline · Saved guidance'}</option>${reachable.localAi?'<option value="local">Local Ollama</option>':''}<option value="gemini">Google Gemini</option><option value="groq" selected>Groq · verified account</option></select></label><button class="btn" id="cat-send" type="button">${lang==='zh'?'詢問':lang==='vi'?'Hỏi':'Ask'}</button></div><p id="cat-groq-note" class="hint" hidden>${lang==='zh'?'Groq 會收到您的描述與問題。':lang==='vi'?'Groq nhận mô tả và câu hỏi của bạn.':'Groq receives your report and question.'}</p><p id="cat-status" role="status"></p><div id="cat-answer" class="cat-answer" aria-live="polite"></div></section>
    ${soloTip?`<p>${soloTip}</p>`:''}
    ${r.hazards.includes('medical')?`<a class="btn" href="#firstaid">${lang==='zh'?'急救與中文求助卡':lang==='vi'?'Sơ cứu và thẻ tiếng Trung':'First aid and Chinese phrase card'}</a>`:''}
    ${r.needs.includes('official_updates')?`<a href="#updates">${t.updates}</a>`:''}
    ${r.hazards.includes('earthquake')?`<a href="#shelters">${t.shelters}</a>`:''}
    <div class="inline"><a class="btn btn-primary" href="#connect">${icon('message')}${t.family}</a><a class="btn" href="#bridge">${t.bridge}</a><button class="btn" id="translate-steps">${lang==='zh'?'翻譯步驟':lang==='vi'?'Dịch các bước':'Translate steps'}</button>${canSpeak()?`<button class="btn" id="read">${icon('sound')}${t.read}</button>`:''}</div>
    ${r.sources.length?`<details><summary>${t.sources}</summary><p class="hint">${lang==='zh'?'內建指引 · 2026 年 12 月 9 日版':'Built-in guidance · 9 December 2026 edition'}</p><ul>${r.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`).join('')}</ul></details>`:''}
    <div class="check-in"><h3>${t.feeling}</h3><button class="chip" id="steady">${t.steadier}</button> <button class="chip" id="afraid">${t.afraid}</button><p role="status" id="mood"></p>
    <div><button type="button" class="text-btn" id="remind"></button></div></div></article>`;
  $('#edit').onclick=()=>{$('#situation').focus();};
  triage=mountTriage($('#triage'),lang,r,el.querySelector('.guidance-steps'),activeQuick?'':detectMood(draft));
  mountSafePlaces($('#safe-places'),lang,r);
  const stopCatResponse=mountCatResponse($('#cat-response'),{lang,draft:activeQuick?.input||draft,result:r,mood:activeQuick?'':detectMood(draft)});
  $('#translate-steps').onclick=()=>{prepareTranslation(r.steps.join('\n'));location.hash='#translate';};
  $('#ground').onclick=()=>{$('#ground-text').textContent=t.grounding;};
  $('#steady').onclick=()=>$('#mood').textContent=t.steadyReply;
  $('#afraid').onclick=()=>$('#mood').textContent=t.afraidReply;
  renderReminder();
  $('#remind').onclick=()=>{
    if(reminderAt){clearReminder();return;}
    reminderAt=Date.now()+30*60_000;
    reminderTimer=setTimeout(renderReminder,30*60_000);
    renderReminder();
  };
  let speaking=false;
  const readButton=$('#read');
  if(readButton) {
    const notice=document.createElement('small');
    notice.textContent=lang==='zh'?'裝置可能會使用線上語音服務朗讀指引。':'Your device may use an online voice to read the guidance.';
    readButton.parentElement.after(notice);
    readButton.onclick=()=>{
      if(speaking){stopGuidance();return;}
      speaking=speakGuidance([...r.steps,r.support].join(' '),lang,()=>{speaking=false;readButton.textContent=t.read;});
      readButton.textContent=speaking?t.silence:t.read;
    };
  }
  const chatVoice=mountVoice($('#cat-voice'),$('#cat-question'),lang);
  const chatAbort=new AbortController();
  const chatProvider=$('#cat-provider');
  let chatBusy=false;
  // Name whichever remote provider will receive the report, not Groq alone.
  chatProvider.onchange=()=>{
    const note=$('#cat-groq-note'),remote=chatProvider.value==='groq'||chatProvider.value==='gemini';
    note.hidden=!remote;
    if(remote){
      const name=chatProvider.value==='gemini'?'Google Gemini':'Groq';
      note.textContent=lang==='zh'?`${name} 會收到您的描述與問題。`:lang==='vi'?`${name} nhận mô tả và câu hỏi của bạn.`:`${name} receives your report and question.`;
    }
  };
  chatProvider.onchange();
  $('#cat-send').onclick=async()=>{
    const question=$('#cat-question').value.trim(),button=$('#cat-send'),status=$('#cat-status'),answer=$('#cat-answer');
    if(chatBusy)return;
    if(!question){$('#cat-question').focus();return;}
    // Crisis wording is answered here from reviewed guidance and never sent to a provider,
    // the same rule the chat already follows. This surface had no such check at all.
    if(detectMood(question)==='crisis'){
      answer.replaceChildren();
      const lead=document.createElement('p');
      lead.innerHTML='<strong>'+(lang==='zh'?'如果你可能傷害自己，或正處於立即危險，請立刻撥打 119。請遠離可能用來傷害自己的物品，並聯繫你信任的人陪著你。'
        :lang==='vi'?'Nếu bạn có thể hành động theo những suy nghĩ này hoặc đang gặp nguy hiểm ngay lúc này, hãy gọi 119 ngay. Hãy tránh xa những vật có thể gây hại và liên hệ người bạn tin tưởng.'
        :'If you may act on these thoughts or are in immediate danger in Taiwan, call 119 now. Move away from anything you could use to hurt yourself and contact someone you trust who can stay with you.')+'</strong>';
      const calls=document.createElement('p');
      calls.className='inline';
      calls.innerHTML='<a class="btn help-btn" href="tel:119">119</a><a class="btn" href="tel:1925">1925</a><a class="btn" href="tel:110">110</a>';
      const note=document.createElement('small');
      note.textContent=lang==='zh'?'已儲存指引 · 未傳送給 AI':lang==='vi'?'Hướng dẫn đã lưu · Không gửi tới AI':'Saved guidance · not sent to an AI provider';
      answer.append(lead,calls,note);
      status.textContent='';
      return;
    }
    // Offline keeps the saved steps on screen rather than asking any provider.
    if(chatProvider.value==='basic'){
      answer.replaceChildren();
      const p=document.createElement('p');
      p.textContent=lang==='zh'?'已選擇離線模式。上方的安全步驟來自已儲存的官方指引。':lang==='vi'?'Đang ở chế độ ngoại tuyến. Các bước an toàn ở trên đến từ hướng dẫn đã lưu.':'Offline mode is selected. The safety steps above come from the saved official guidance.';
      const meta=document.createElement('small');
      meta.textContent=lang==='zh'?'已儲存指引':lang==='vi'?'Hướng dẫn đã lưu':'Saved guidance';
      answer.append(p,meta);
      status.textContent='';
      return;
    }
    if(lang==='vi'&&!activeQuick){status.textContent='Free-form Vietnamese disaster classification is not supported yet. Choose a quick situation first.';return;}
    chatBusy=true;button.setAttribute('aria-busy','true');answer.replaceChildren();status.textContent=lang==='zh'?'貓隊長正在思考…':'Captain Cat is thinking…';
    try{
      let reply='';
      const response=await fetch('/api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'chat',language:'English',report:activeQuick?.input||draft,reportLanguage:lang==='zh'?'zh':'en',question,emotion:detectedEmotion,provider:chatProvider.value}),signal:chatAbort.signal});
      const data=await response.json();if(!response.ok)throw Error(data.reason||'model');reply=data.text;
      const p=document.createElement('p');p.textContent=reply;const meta=document.createElement('small');meta.textContent=`${data.provider} · ${data.model} · AI explanation of the steps above`;answer.append(p,meta);
      if(reply&&canSpeak()){const read=document.createElement('button');read.type='button';read.className='btn';read.textContent=lang==='zh'?'朗讀回覆':'Read reply aloud';read.onclick=()=>speakGuidance(reply,lang,()=>{read.textContent=lang==='zh'?'朗讀回覆':'Read reply aloud';});answer.append(read);}
      status.textContent='';
    }catch(error){if(!chatAbort.signal.aborted)status.textContent=error.message==='sign_in_required'?'Sign in with a verified email under Account to use Groq.':error.message==='ai_unconfigured'?'Groq is not configured on this server.':lang==='zh'?'AI 暫時無法使用。上方的安全步驟仍可使用。':`AI unavailable (${error.message}). The safety steps above still work.`;}
    finally{chatBusy=false;if(button.isConnected)button.removeAttribute('aria-busy');}
  };
  cleanupResult=()=>{chatAbort.abort();chatVoice();if(speaking)stopGuidance();triage?.dispose();triage=null;stopCatResponse();};
  showEmotionResult(chatAbort.signal);
  if(focus){
    const heading=$('#result-heading');
    heading.focus({preventScroll:true});
    el.scrollIntoView({block:'start'});
  }
}
function mountTrustedDialer(host){
  host.setAttribute('aria-labelledby','urgent-contact-heading');
  host.innerHTML=`<h2 id="urgent-contact-heading">Trusted contact</h2>
    <p>Save a number on this device for moments when you want someone with you.</p>
    <label for="urgent-contact-input">Trusted contact number</label>
    <input type="tel" id="urgent-contact-input" inputmode="tel" autocomplete="off">
    <div class="inline">
      <button type="button" class="btn" id="contact-save">Save number</button>
      <a class="btn btn-primary" id="contact-dial" hidden>Open dialer</a>
      <button type="button" class="btn" id="contact-countdown" disabled>Open dialer in 5 seconds</button>
      <button type="button" class="btn" id="contact-cancel" hidden>Cancel countdown</button>
    </div>
    <p>The phone may ask you to confirm the call. For urgent rescue in Taiwan, use 119.</p>
    <p id="contact-status" role="status"></p>`;
  const field=$('#urgent-contact-input'), dial=$('#contact-dial'), start=$('#contact-countdown');
  const cancel=$('#contact-cancel'), status=$('#contact-status');
  const normalize=raw=>raw.trim().replace(/[ ()-]/g,'');
  const valid=number=>/^\+?\d{6,15}$/.test(number);
  let saved='', timer=null;
  try{saved=normalize(localStorage.getItem('sr-urgent-contact')||'');}catch{}
  if(!valid(saved))saved='';
  field.value=saved;
  const update=()=>{
    dial.hidden=!saved;
    if(saved)dial.href='tel:'+saved;
    else dial.removeAttribute('href');
    start.disabled=!saved||timer!==null;
  };
  const stopCountdown=(message='')=>{
    if(timer!==null)clearInterval(timer);
    timer=null;
    cancel.hidden=true;
    status.textContent=message;
    update();
  };
  $('#contact-save').onclick=()=>{
    const number=normalize(field.value);
    stopCountdown();
    if(number&&!valid(number)){
      status.textContent='Enter a valid phone number with area or country code where needed.';
      field.focus();
      return;
    }
    try{
      if(number)localStorage.setItem('sr-urgent-contact',number);
      else localStorage.removeItem('sr-urgent-contact');
    }catch{
      status.textContent='This browser could not save the number.';
      return;
    }
    saved=number;
    field.value=number;
    status.textContent=saved?'Trusted contact saved on this device.':'Trusted contact removed.';
    update();
  };
  const cancelIfRunning=()=>{if(timer!==null)stopCountdown('Countdown cancelled.');};
  field.oninput=cancelIfRunning;
  dial.onclick=()=>stopCountdown('Complete the call in your phone app.');
  cancel.onclick=cancelIfRunning;
  start.onclick=()=>{
    if(!saved||timer!==null)return;
    const deadline=Date.now()+5000;
    const tick=()=>{
      if(!host.isConnected||document.hidden){cancelIfRunning();return;}
      const seconds=Math.ceil((deadline-Date.now())/1000);
      if(seconds<=0){
        stopCountdown('Dialer requested. Tap Open dialer if it does not appear.');
        location.href=dial.href;
        return;
      }
      status.textContent=`Opening the dialer for ${saved} in ${seconds} seconds.`;
    };
    timer=setInterval(tick,1000);
    cancel.hidden=false;
    update();
    tick();
  };
  const visibility=()=>{if(document.hidden)cancelIfRunning();};
  document.addEventListener('visibilitychange',visibility);
  update();
  return ()=>{cancelIfRunning();document.removeEventListener('visibilitychange',visibility);};
}

async function showEmotionResult(signal){
  const sequence=++emotionSequence, box=$('#emotion-result');
  detectedEmotion='';
  if(!box||activeQuick)return;
  const suggestions={
    Calm:'Follow the steps above one at a time.',
    Anger:'If you are physically safe, give yourself a moment before deciding what to do next.',
    Sadness:'If you are safe, consider telling someone you trust what you need right now.',
    Anxiety:'Focus on one step. If you are safe, notice where your feet touch the ground.',
    Panic:'If you are in danger, focus on the first safety step. If you are safe, feel your feet on the ground and let your breath slow at a comfortable pace.'
  };
  const renderSupport=(emotion)=>{
    if(signal.aborted||sequence!==emotionSequence||!box.isConnected)return;
    detectedEmotion=emotion||'';
    const tip=document.createElement('p');
    tip.textContent=suggestions[emotion]||'If you feel overwhelmed, focus on the first safety step above. You can reach someone you trust when it is safe.';
    box.replaceChildren(tip);
    if(emotion){
      const cat=box.closest('.result-card')?.querySelector('.cat-reply img');
      if(cat)cat.src=`./assets/captain-cat-${emotion.toLowerCase()}.png`;
    }
    if(emotion==='Panic'){
      const contact=document.createElement('button');
      contact.type='button';
      contact.className='btn';
      contact.textContent='Open trusted contact';
      contact.onclick=()=>{
        $('#urgent-contact-input').focus();
        $('#urgent-contact').scrollIntoView({block:'nearest'});
      };
      box.append(contact);
    }
  };
  const moods={panic:'Panic',anxiety:'Anxiety',anger:'Anger',stress:'Anxiety',sadness:'Sadness'};
  const reported=detectMood(draft);
  renderSupport(moods[reported]);
  if(reported)return;
  try{
    const response=await fetch('/api/emotion',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([signal,AbortSignal.timeout(20000)]),body:JSON.stringify({text:draft,language:lang==='zh'?'zh':lang==='vi'?'vi':'en'})});
    if(!response.ok)return;
    const {emotion,model}=await response.json();
    if(Object.hasOwn(suggestions,emotion)){renderSupport(emotion);if(model!=='rule-fallback')triage?.update(emotion);}
  }catch{}
}

function clearReminder(){clearTimeout(reminderTimer);reminderAt=0;renderReminder();}
function renderReminder(){
  const el=$('#follow-up'),button=$('#remind'),zh=lang==='zh';
  if(button)button.textContent=reminderAt?(zh?'取消稍後關懷':'Cancel check-in'):(zh?'30 分鐘後在此分頁關懷我':'Check in with me in this tab in 30 minutes');
  el.hidden=!reminderAt||Date.now()<reminderAt;
  if(el.hidden){el.replaceChildren();return;}
  el.innerHTML=`<div class="card stack"><h2>${copy[lang].feeling}</h2><a href="#connect">${copy[lang].family}</a><a href="tel:1925">${zh?'1925 安心專線（24 小時）':lang==='vi'?'1925 · Đường dây hỗ trợ tâm lý 24 giờ':'1925 · 24-hour mental health support'}</a><a href="https://www.mohw.gov.tw/chtm/cp-23-135-1.html" target="_blank" rel="noopener noreferrer">MOHW · 衛生福利部</a><div><button class="btn">${zh?'完成關懷':lang==='vi'?'Đóng':'Dismiss check-in'}</button></div></div>`;
  el.querySelector('button').onclick=clearReminder;
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderReminder();});
$('#theme').onclick=()=>{const dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';try{localStorage.setItem('sr-theme',dark?'dark':'light');}catch{}render();};
$('#skip').onclick=e=>{e.preventDefault();$('#main').focus();};
let installPrompt;
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();installPrompt=event;$('#install').hidden=false;
});
$('#install').onclick=async()=>{
  if(!installPrompt)return;
  const prompt=installPrompt;installPrompt=null;$('#install').hidden=true;
  await prompt.prompt();
};
window.addEventListener('appinstalled',()=>{installPrompt=null;$('#install').hidden=true;});
function showRoute(){
  // On the help page the chat is mounted inline, so the floating button would be a second
  // copy of the same conversation. Close the popup and hide its button while we are here.
  if(route()==='guide')window.__closeCaptainChat?.();
  render();
  if($('#result[data-handoff]'))return;
  $('#main').focus({preventScroll:true});
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',showRoute);
window.addEventListener('sr-guide-handoff',showRoute);
window.addEventListener('online',status);window.addEventListener('offline',status);
// Ask once what this deployment can reach, so the AI service list never offers a
// service that is not there. Re-render if the answer changes what is on offer.
probeReachable().then(()=>{if(reachable.localAi)render();});
render();
// Persistent floating Captain Cat popup (mental health, general English chat, and travel/food search) on every page.
(() => {
  const root=$('#cat-popup-root');
  if(!root)return;
  root.className='chat-widget';
  root.innerHTML=`<div class="chat-popup" id="chat-popup" role="dialog" aria-label="Ask Captain Cat" hidden>
      <button type="button" class="chat-popup-close" id="chat-popup-close" aria-label="Close chat">✕</button>
      <div id="chat-popup-body"></div>
    </div>
    <button type="button" class="chat-fab" id="chat-fab" aria-expanded="false" aria-controls="chat-popup">
      <img src="./assets/captain-cat.webp" alt="" width="28" height="28"><span>Ask Captain Cat</span>
    </button>`;
  const popup=$('#chat-popup'),fab=$('#chat-fab'),closeBtn=$('#chat-popup-close'),body=$('#chat-popup-body');
  let mounted=false;
  const ensureMounted=()=>{
    if(mounted)return;
    mounted=true;
    mountChat(body,'en',async()=>{
      const atlas=await loadAtlas();
      const city=atlas.cities.find(item=>item.id===readCity())||atlas.cities[0];
      return {rows:loadOfficial().catch(()=>({rows:[]})),picks:atlas.places,from:city,cityName:city.name[0],located:false,day:null,
        forecast:(request,options)=>weatherFor(atlas,city,request,options)};
    });
  };
  const setOpen=(open,initialAsk)=>{
    if(open)ensureMounted();
    popup.hidden=!open;
    fab.hidden=open;
    fab.setAttribute('aria-expanded',String(open));
    if(open){
      if(initialAsk){
        const input=body.querySelector('#chat-input'), form=body.querySelector('#chat-form');
        if(input && form){input.value=initialAsk;form.dispatchEvent(new Event('submit',{cancelable:true}));}
      }
      body.querySelector('#chat-input')?.focus();
    }
  };
  window.__openCaptainChat=(initialAsk)=>setOpen(true,initialAsk);
  window.__closeCaptainChat=()=>setOpen(false);
  fab.onclick=()=>setOpen(popup.hidden);
  closeBtn.onclick=()=>setOpen(false);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!popup.hidden)setOpen(false);});
  // The field guide gets the safety-report popup; the mental-health chat covers every other screen.
  // Only one floating button is shown at a time: both sit in the same corner.
  const guideHost=document.createElement('div');
  guideHost.id='guide-cat-popup';
  guideHost.hidden=true;
  document.body.append(guideHost);
  const syncGuidePopup=()=>{
    const onGuide=route()==='guide';
    // The help page carries the Captain Cat panel inline now, so the floating safety popup
    // is no longer mounted: it was a second copy of this whole page - its own report box,
    // its own Get steps button, its own question box - sitting on top of the real one.
    // One conversation per page. The mental-health button still covers every other screen.
    guideHost.hidden=true;
    root.style.display=onGuide?'none':'';
  };
  syncGuidePopup();
  window.addEventListener('hashchange',syncGuidePopup);
  window.addEventListener('sr-guide-handoff',syncGuidePopup);
})();
if('serviceWorker' in navigator) {
  const priorController=navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(priorController){
      try{if(sessionStorage.getItem('sr-refreshed-v46'))return;sessionStorage.setItem('sr-refreshed-v46','1');}catch{}
      location.reload();
    }
  });
  const activateWorker=async()=>{
    const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    registration.update().catch(()=>{});
    if(!registration.active) await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
    offlineReady=true;status();
  };
  // A first visit that arrives while the server is still waking gets 503 on sw.js, so retry once before reporting failure.
  activateWorker().catch(()=>new Promise(resolve=>setTimeout(resolve,4000)).then(activateWorker).catch(()=>{offlineFailed=true;status();}));
} else {offlineFailed=true;status();}
