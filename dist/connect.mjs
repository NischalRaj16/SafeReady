import {icon} from './icons.mjs';

// Taiwan emergency numbers: https://eng.tycg.gov.tw/cp.aspx?n=5719
// Mountain rescue and mobile fallback: https://hike.taiwan.gov.tw/en/notice_a3.aspx
// Private inputs live only in the mounted screen. User actions open device handlers.
const strings = {
  en: {
    emergency: 'Emergency contacts', dialInfo: 'Choose a number to open your dialer. Complete the call on your phone.',
    rescue: '119 · Fire, ambulance & rescue', police: '110 · Police',
    fallback: 'If neither number connects, try the mobile emergency number within reach of a cellular network.',
    fallbackLink: 'Dial 112',
    family: 'Check in with family', number: 'Recipient mobile number(s)', message: 'Your message',
    group: 'Separate multiple numbers with commas. In a group message, recipients may see each other’s numbers.',
    rewrite: 'Choose a suggested draft', standard: 'Standard', short: 'Shorter', calm: 'Calmer', useDraft: 'Replace text with suggestion',
    review: 'Review message', reviewHint: 'Step 1 of 2. Next you’ll check the text, then a Send button opens your messaging app.', reviewed: 'Review before opening Messages', to: 'To',
    openSms: 'Send your message', edit: 'Edit draft', copy: 'Copy message',
    empty: 'Enter a message first.', invalid: 'Enter a mobile number, including the country code for an overseas recipient.',
    reviewNote: 'Opens your messaging app. Tap Send there to complete.',
    // Shown when the location estimate is attached, so it is never a surprise in the text.
    reviewGps: 'Your location estimate is included in the text above.',
    // No browser can be asked whether an SMS handler exists, so this is phrased as a
    // likelihood and the send action stays available either way.
    noSmsHandler: 'On a computer there may be no messaging app to open. Use Copy message and paste it into the app you use.',
    copied: 'Text copied.', copyManually: 'Select and copy the reviewed text below.',
    position: 'Your location', gpsInfo: 'Get one location estimate to read to a dispatcher or add to your family message.',
    gpsReset: 'To include a location after changing language, request a new estimate.',
    get: 'Get my location', again: 'Update my location', clear: 'Clear location', loading: 'Requesting location…',
    noGps: 'Location is unavailable here. Enter a nearby landmark or trail marker in your message.',
    deny: 'Location access was denied. You can type a landmark in your message.',
    timeout: 'The location request timed out. Try again or use a landmark.',
    gpsFail: 'A location estimate could not be obtained. Try again or use a landmark.',
    location: 'Location estimate', accuracy: 'accuracy', metres: 'm', measured: 'measured',
    include: 'Include this location estimate in my message',
    evidence: 'Media preview', select: 'Choose a photo, audio clip or video',
    local: 'Files stay on this device during preview. Opening the share menu lets you choose an app and recipient.',
    consent: 'Allow this file to be handed to the device share menu. It may contain location or other metadata.',
    share: 'Open share menu', remove: 'Remove file', large: 'Choose a file up to 32 MB for preview.',
    badMedia: 'Choose a supported photo, audio clip or video.', unsupportedPreview: 'Your browser cannot preview this file format.',
    preview: 'Selected photo', shareUnavailable: 'File sharing is unavailable in this browser. Use your device’s messaging app to attach the original file.',
    shareFail: 'The share menu could not open. You can attach the original file in your messaging app.', canceled: 'Sharing canceled.',
    speech: 'Start voice input', stop: 'Stop voice input', voicePrivacy: 'Voice input may send microphone audio to your browser’s speech provider, or to SafeReady’s transcription service if that fails.',
    noSpeech: 'Voice input is unavailable in this browser. Type your situation in the text field.',
    listen: 'Listening…', done: 'Voice input ended. Review the text before continuing.',
    micDenied: 'Microphone access was denied. You can type your situation.',
    micError: 'Voice input stopped. Check your microphone and connection, or type your situation.',
    noHeard: 'I couldn’t hear that. Try again or type your message.',
    localListening: 'Listening… tap stop when you finish.',
    transcribing: 'Transcribing…',
    ready: label => label ? `Transcript ready. Check the text, then press “${label}”.` : 'Transcript ready. Check the text, then send it yourself.',
  },
  zh: {
    emergency: '緊急聯絡電話', dialInfo: '點選號碼開啟撥號畫面，再由您撥出。',
    rescue: '119 · 消防、救護與救難', police: '110 · 警察',
    fallback: '若兩支電話都無法接通，在有行動網路訊號涵蓋的地方，可改用手機緊急電話。',
    fallbackLink: '撥打 112',
    family: '向親友報平安', number: '收件人手機號碼', message: '訊息內容',
    group: '多組號碼請用逗號分隔。群組簡訊的收件人可能會看到彼此的號碼。',
    rewrite: '選擇建議草稿', standard: '一般', short: '簡短', calm: '溫和', useDraft: '以建議草稿取代原文',
    review: '預覽訊息', reviewHint: '第 1 步，共 2 步。接著確認內容，然後「送出訊息」會開啟您的簡訊程式。', reviewed: '開啟簡訊前請確認內容', to: '收件人',
    openSms: '送出訊息', edit: '編輯草稿', copy: '複製訊息',
    empty: '請先輸入訊息。', invalid: '請輸入手機號碼。若收件人在海外，請加上國碼。',
    reviewNote: '將開啟您的簡訊程式，請在該程式中按下傳送以完成。',
    reviewGps: '上方內容已包含您的位置估計。',
    noSmsHandler: '在電腦上可能沒有可開啟的簡訊程式。請使用「複製訊息」，再貼到您慣用的程式中。',
    copied: '已複製文字。', copyManually: '請選取下方已確認的文字並複製。',
    position: '我的位置', gpsInfo: '取得一次定位，可向救援人員口述位置，或將位置加入親友簡訊。',
    gpsReset: '切換語言後，若要在訊息中加入位置，請重新定位。',
    get: '取得我的位置', again: '更新我的位置', clear: '清除位置', loading: '正在定位…',
    noGps: '此環境無法提供定位。可在訊息中輸入附近地標或步道里程樁。',
    deny: '定位權限未開啟。可改在訊息中輸入地標。',
    timeout: '定位逾時。請再試一次，或改用附近地標。',
    gpsFail: '無法取得定位。請再試一次，或改用附近地標。',
    location: '約略位置', accuracy: '誤差約', metres: '公尺', measured: '定位時間',
    include: '將本次定位資料加入訊息',
    evidence: '影音預覽', select: '選擇照片、錄音或影片',
    local: '預覽時檔案僅留在此裝置。開啟分享選單後，您可以選擇應用程式和收件人。',
    consent: '我同意將此檔交給裝置的分享選單。檔案可能包含位置或其他中繼資料。',
    share: '開啟分享選單', remove: '移除檔案', large: '請選擇 32 MB 以內的檔案進行預覽。',
    badMedia: '請選擇支援的照片、錄音或影片格式。', unsupportedPreview: '此瀏覽器無法預覽這種檔案格式。',
    preview: '已選擇的照片', shareUnavailable: '此瀏覽器無法分享檔案。您可自行在通訊軟體中加入原始檔案。',
    shareFail: '無法開啟分享選單。您可在通訊軟體中加入原始檔案。', canceled: '已取消分享。',
    speech: '語音輸入', stop: '停止語音輸入', voicePrivacy: '語音輸入可能會將麥克風音訊傳送給瀏覽器的語音服務，若失敗則改由 SafeReady 的語音辨識服務處理。',
    noSpeech: '此瀏覽器不支援語音輸入，請在輸入欄中描述情況。',
    listen: '正在聆聽…', done: '語音輸入已結束。請在繼續前檢查文字。',
    micDenied: '麥克風權限未開啟，您可以改用文字輸入。',
    micError: '語音輸入已停止。請檢查麥克風及網路，或改用文字輸入。',
    noHeard: '我沒有聽到聲音，請再試一次或改用文字輸入。',
    localListening: '錄音中…說完請再按一次停止。',
    transcribing: '正在辨識語音…',
    ready: label => label ? `語音已轉成文字，請確認後按「${label}」。` : '語音已轉成文字，請確認後自行送出。',
  },
};
strings.vi = {...strings.en,emergency:'Số khẩn cấp',dialInfo:'Chọn số để mở ứng dụng gọi điện và tự thực hiện cuộc gọi.',rescue:'119 · Cứu hỏa, cấp cứu và cứu hộ',police:'110 · Cảnh sát',family:'Liên hệ gia đình',number:'Số điện thoại người nhận',message:'Nội dung tin nhắn',group:'Phân cách nhiều số bằng dấu phẩy. Người nhận có thể nhìn thấy số của nhau.',rewrite:'Chọn bản nháp gợi ý',standard:'Thông thường',short:'Ngắn hơn',calm:'Nhẹ nhàng',useDraft:'Dùng bản nháp gợi ý',review:'Xem trước tin nhắn',reviewHint:'Bước 1/2. Tiếp theo bạn kiểm tra nội dung, rồi nút Gửi sẽ mở ứng dụng nhắn tin.',reviewed:'Kiểm tra trước khi mở tin nhắn',to:'Gửi tới',openSms:'Gửi tin nhắn của bạn',edit:'Sửa tin nhắn',copy:'Sao chép tin nhắn',reviewNote:'Mở ứng dụng nhắn tin của bạn. Nhấn Gửi ở đó để hoàn tất.',reviewGps:'Ước tính vị trí của bạn đã có trong nội dung ở trên.',noSmsHandler:'Trên máy tính có thể không có ứng dụng nhắn tin để mở. Hãy dùng Sao chép tin nhắn rồi dán vào ứng dụng bạn dùng.',position:'Vị trí của bạn',gpsInfo:'Lấy một vị trí ước tính để đọc cho cứu hộ hoặc thêm vào tin nhắn.',get:'Lấy vị trí',again:'Cập nhật vị trí',clear:'Xóa vị trí',include:'Thêm vị trí ước tính vào tin nhắn',location:'Vị trí ước tính',accuracy:'Sai số',measured:'Thời điểm đo',evidence:'Xem trước tệp',select:'Chọn ảnh, âm thanh hoặc video',speech:'Nhập bằng giọng nói',stop:'Dừng ghi âm',voicePrivacy:'Giọng nói có thể được gửi tới dịch vụ nhận dạng của trình duyệt.',noSpeech:'Trình duyệt không hỗ trợ nhập giọng nói. Hãy nhập bằng bàn phím.'};
const tFor = (lang) => strings[lang] || strings.en;
const locale = (lang) => lang === 'zh' ? 'zh-TW' : lang === 'vi' ? 'vi-VN' : 'en-US';

export function makeSmsUri(phone, body) {
  const numbers = phone.split(/[,，]/u).map(p => p.trim().replace(/[ ()-]/g, ''));
  if (numbers.some(n => !/^\+?\d{6,15}$/.test(n)) || !body.trim()) return null;
  const query = new URLSearchParams({body}).toString().replace(/\+/g, '%20');
  return 'sms:' + [...new Set(numbers)].join(',') + '?' + query;
}

const topics = {
  earthquake:['a possible earthquake','地震'], tsunami:['a possible tsunami','海嘯'], fire:['a fire concern','火警'],
  flood:['possible flooding','淹水'], landslide:['a possible landslide','崩塌'], typhoon:['severe weather','劇烈天氣'],
  medical:['a health concern','身體狀況'], trapped:['a possible need for rescue','救援'], lost_hiker:['the trail','登山路線'],
};
export function familyDraft(context, lang = 'en', style = 'standard') {
  const topic = context?.hazards?.map(key => Object.hasOwn(topics, key) ? topics[key] : null).find(Boolean);
  if (lang === 'vi') return style === 'short' ? 'Mình đang ở Đài Loan. Hãy trả lời mình khi có thể.' : 'Mình đang ở Đài Loan. Mình muốn liên lạc với bạn. Hãy trả lời mình khi nhận được tin nhắn này.';
  if (lang === 'zh') {
    const start = topic ? '我在台灣，想和你聊聊' + topic[1] + '的情況。' : '我在台灣，想跟你聯絡。';
    if (style === 'short') return (topic ? '想和你聊聊' + topic[1] + '。' : '我在台灣。') + '請回覆我。';
    return start + (style === 'calm' ? '聽到你的消息會讓我安心。方便時請回覆。' : '收到訊息後請回覆我。');
  }
  const start = topic ? 'I’m checking in from Taiwan about ' + topic[0] + '.' : 'I’m checking in from Taiwan.';
  if (style === 'short') return (topic ? 'Checking in about ' + topic[0] + '.' : 'Checking in from Taiwan.') + ' Please reply.';
  return start + (style === 'calm' ? ' Hearing from you would help. Please reply when you can.' : ' Please reply when you receive this.');
}

export function formatPosition(position, lang = 'en') {
  const t = tFor(lang);
  const {latitude, longitude, accuracy} = position.coords;
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) return '';
  const parts = [t.location + ' ' + latitude.toFixed(5) + ', ' + longitude.toFixed(5)];
  if (Number.isFinite(accuracy) && accuracy >= 0) parts.push(t.accuracy + ' ±' + Math.ceil(accuracy) + ' ' + t.metres);
  if (Number.isFinite(position.timestamp)) {
    const when = new Intl.DateTimeFormat(locale(lang), {
      timeZone:'Asia/Taipei', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit',
      timeZoneName:'short',
    }).format(position.timestamp);
    parts.push(t.measured + ' ' + when);
  }
  return parts.join(' · ');
}

export function mountConnect(element, lang = 'en', context, initialDraft) {
  const t = tFor(lang);
  // The template interpolates only bundled translations. User inputs use textContent/value.
  element.innerHTML = `
    <div class="stack personal-tools">
      <section class="card stack">
        <h2 class="section-title">${t.emergency}</h2>
        <p class="hint">${t.dialInfo}</p>
        <div class="inline"><a class="btn btn-primary" href="tel:119">${t.rescue}</a>
          <a class="btn" href="tel:110">${t.police}</a></div>
        <p class="hint">${t.fallback} <a href="tel:112">${t.fallbackLink}</a></p>
      </section>
      <section class="card stack">
        <h2 class="section-title">${t.family}</h2>
        <label class="stack">${t.number}<input class="field" data-id="phone" type="text" autocomplete="off" placeholder="+886…" aria-describedby="family-number-help"></label>
        <p class="hint" id="family-number-help">${t.group}</p>
        <label class="stack">${t.message}<textarea class="field" data-id="body" rows="3" maxlength="2000"></textarea></label>
        <details><summary>${t.rewrite}</summary><div class="stack">
          <label class="stack">${t.rewrite}<select class="field" data-id="style"><option value="standard">${t.standard}</option><option value="short">${t.short}</option><option value="calm">${t.calm}</option></select></label>
          <p data-id="sample"></p><div><button class="btn" type="button" data-id="useDraft">${t.useDraft}</button></div>
        </div></details>
        <div class="stack">
          <h3>${t.position}</h3>
          <p class="hint">${t.gpsInfo}</p>
          <div class="inline"><button class="btn" type="button" data-id="gps">${t.get}</button>
            <button class="btn" type="button" data-id="clearGps" hidden>${t.clear}</button></div>
          <p class="hint" role="status" data-id="gpsStatus"></p>
          <div data-id="gpsOption" hidden><label><input data-id="includeGps" type="checkbox"> ${t.include}</label></div>
        </div>
        <div><button class="btn btn-primary" type="button" data-id="review">${t.review}</button>
          <p class="hint">${t.reviewHint}</p></div>
        <p class="hint" role="status" data-id="draftStatus"></p>
        <div data-id="receipt" hidden>
          <div class="stack">
            <h3 data-id="reviewTitle" tabindex="-1">${t.reviewed}</h3>
            <strong data-id="reviewPhone"></strong>
            <p data-id="reviewBody" style="white-space:pre-wrap;overflow-wrap:anywhere" tabindex="0"></p>
            <p class="hint" data-id="reviewGps" hidden>${t.reviewGps}</p>
            <p class="hint">${t.reviewNote}</p>
            <div class="inline"><a class="btn btn-primary" data-id="sms">${t.openSms}</a>
              <button class="btn" type="button" data-id="copy">${t.copy}</button>
              <button class="btn" type="button" data-id="edit">${t.edit}</button></div>
            <p class="hint" data-id="noSms" hidden>${t.noSmsHandler}</p>
            <p class="hint" role="status" data-id="copyStatus"></p>
          </div>
        </div>
      </section>
      <section class="card stack">
        <h2 class="section-title">${t.evidence}</h2>
        <p class="hint">${t.local}</p>
        <label class="stack">${t.select}<input data-id="file" class="field" type="file" accept="image/*,audio/*,video/*"></label>
        <div data-id="mediaView"></div>
        <div data-id="fileActions" hidden>
          <div class="stack"><div data-id="shareOptions" hidden>
            <label><input data-id="consent" type="checkbox"> ${t.consent}</label>
            <div><button class="btn" type="button" data-id="share" disabled>${t.share}</button></div></div>
            <div><button class="btn" type="button" data-id="remove">${t.remove}</button></div></div>
        </div>
        <p class="hint" role="status" data-id="fileStatus"></p>
      </section>
    </div>`;
  const ui = Object.fromEntries([...element.querySelectorAll('[data-id]')].map(el => [el.dataset.id, el]));
  let bodyEdited = typeof initialDraft?.body === 'string';
  ui.sample.textContent = familyDraft(context, lang);
  ui.body.value = bodyEdited ? initialDraft.body : ui.sample.textContent;
  ui.phone.value = typeof initialDraft?.phone === 'string' ? initialDraft.phone : '';
  if (initialDraft) ui.gpsStatus.textContent = t.gpsReset;
  ui.body.addEventListener('input', () => {bodyEdited = true;});
  ui.style.onchange = () => {ui.sample.textContent = familyDraft(context, lang, ui.style.value);};
  ui.useDraft.onclick = () => {
    discardReview();
    ui.body.value = ui.sample.textContent;
    bodyEdited = true;
    ui.body.focus();
  };
  let locationText = '';
  let gpsGeneration = 0;
  let previewUrl = null;
  let selectedFile = null;
  // A review is only ever valid for the exact recipient, text and location it was made
  // against, so any change to those drops it and the send action goes with it. Without
  // that, the button would still open the composer carrying content nobody reviewed.
  function discardReview() {
    ui.receipt.hidden = true;
    ui.sms.removeAttribute('href');
    ui.reviewBody.textContent = '';
    ui.reviewPhone.textContent = '';
    ui.reviewGps.hidden = true;
    ui.noSms.hidden = true;
    ui.draftStatus.textContent = '';
    ui.copyStatus.textContent = '';
  }
  for (const input of [ui.phone, ui.body, ui.includeGps]) input.addEventListener('input', discardReview);
  ui.edit.onclick = () => {
    discardReview();
    ui.body.focus();
  };
  ui.review.onclick = () => {
    discardReview();
    const body = ui.body.value.trim();
    if (!body) {
      ui.draftStatus.textContent = t.empty;
      ui.body.focus();
      return;
    }
    const reviewed = ui.includeGps.checked && locationText ? body + '\n' + locationText : body;
    const href = makeSmsUri(ui.phone.value, reviewed);
    if (!href) {
      ui.draftStatus.textContent = t.invalid;
      ui.phone.focus();
      return;
    }
    ui.reviewPhone.textContent = t.to + ' ' + ui.phone.value.trim();
    ui.reviewBody.textContent = reviewed;
    // Flag the attached location rather than repeating the coordinates: the text above is
    // exactly what the composer receives, and showing it twice invites doubt about which
    // one is real.
    ui.reviewGps.hidden = !(ui.includeGps.checked && locationText);
    // Nothing can be asked of the browser about SMS handlers, so this is a likelihood,
    // and the send action stays available in case the guess is wrong.
    ui.noSms.hidden = Boolean(navigator.maxTouchPoints) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
    ui.sms.href = href;
    ui.receipt.hidden = false;
    ui.reviewTitle.focus();
  };
  ui.copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(ui.reviewBody.textContent);
      ui.copyStatus.textContent = t.copied;
    } catch {
      ui.copyStatus.textContent = t.copyManually;
      ui.reviewBody.focus();
      const range = document.createRange();
      range.selectNodeContents(ui.reviewBody);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
  };
  function clearGps() {
    gpsGeneration++;
    locationText = '';
    ui.includeGps.checked = false;
    ui.gpsOption.hidden = true;
    ui.clearGps.hidden = true;
    ui.gps.textContent = t.get;
    ui.gps.disabled = false;
    ui.gpsStatus.textContent = '';
    discardReview();
  }
  ui.clearGps.onclick = () => {clearGps(); ui.gps.focus();};
  ui.gps.onclick = () => {
    clearGps();
    const generation = gpsGeneration;
    if (!navigator.geolocation) {
      ui.gpsStatus.textContent = t.noGps;
      return;
    }
    ui.gpsStatus.textContent = t.loading;
    ui.gps.disabled = true;
    ui.clearGps.hidden = false;
    try {
      navigator.geolocation.getCurrentPosition(position => {
        if (generation !== gpsGeneration) return;
        locationText = formatPosition(position, lang);
        ui.gpsStatus.textContent = locationText || t.gpsFail;
        ui.gpsOption.hidden = !locationText;
        ui.gps.textContent = t.again;
        ui.gps.disabled = false;
      }, error => {
        if (generation !== gpsGeneration) return;
        clearGps();
        ui.gpsStatus.textContent = error.code === 1 ? t.deny : error.code === 3 ? t.timeout : t.gpsFail;
      }, {enableHighAccuracy:true, timeout:15000, maximumAge:0});
    } catch {
      clearGps();
      ui.gpsStatus.textContent = t.gpsFail;
    }
  };
  function removeFile() {
    selectedFile = null;
    ui.mediaView.replaceChildren();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    ui.consent.checked = false;
    ui.share.disabled = true;
    ui.fileActions.hidden = true;
    ui.shareOptions.hidden = true;
    ui.fileStatus.textContent = '';
  }
  ui.file.onchange = () => {
    removeFile();
    const file = ui.file.files[0];
    if (!file) return;
    const kind = file.type.split('/')[0];
    if (!['image', 'audio', 'video'].includes(kind) || file.type === 'image/svg+xml' || file.size > 32 * 1024 * 1024) {
      ui.file.value = '';
      ui.fileStatus.textContent = file.size > 32 * 1024 * 1024 ? t.large : t.badMedia;
      return;
    }
    selectedFile = file;
    previewUrl = URL.createObjectURL(file);
    const preview = document.createElement(kind === 'image' ? 'img' : kind);
    preview.style.cssText = 'display:block;max-width:100%;max-height:18rem;border-radius:0.6rem;';
    if (kind === 'image') preview.alt = t.preview + ' · ' + file.name;
    else {preview.controls = true; preview.preload = 'metadata';}
    preview.onerror = () => {
      if (file === selectedFile) ui.fileStatus.textContent = t.unsupportedPreview;
    };
    preview.src = previewUrl;
    ui.mediaView.append(preview);
    ui.fileActions.hidden = false;
    let canShareFile = false;
    try {canShareFile = Boolean(navigator.share && navigator.canShare?.({files:[file]}));} catch {}
    ui.shareOptions.hidden = !canShareFile;
    if (!canShareFile) ui.fileStatus.textContent = t.shareUnavailable;
  };
  ui.remove.onclick = () => {removeFile(); ui.file.value = ''; ui.file.focus();};
  ui.consent.onchange = () => {ui.share.disabled = !ui.consent.checked;};
  ui.share.onclick = async () => {
    if (!selectedFile || !ui.consent.checked) return;
    const file = selectedFile;
    ui.consent.checked = false;
    ui.share.disabled = true;
    try {
      await navigator.share({files:[file]});
    } catch (error) {
      if (selectedFile === file) ui.fileStatus.textContent = error.name === 'AbortError' ? t.canceled : t.shareFail;
    }
  };
  const cleanup = () => {
    clearGps();
    removeFile();
    ui.file.value = '';
    ui.body.value = '';
    ui.phone.value = '';
  };
  cleanup.readDraft = () => ({phone:ui.phone.value, body:bodyEdited ? ui.body.value : null});
  return cleanup;
}

// Live dictation rewrites the same stretch of text on every interim result, so it needs
// to replace rather than append: the baseline is whatever was already in the box when the
// microphone started, and everything after it belongs to this dictation.
function showLive(textarea, lang, baseline, words) {
  const space = baseline.trim() && lang !== 'zh' ? ' ' : '';
  const combined = words ? baseline.trimEnd() + space + words : baseline;
  textarea.value = textarea.maxLength >= 0 ? combined.slice(0, textarea.maxLength) : combined;
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
}

function appendTranscript(textarea, lang, words) {
  const clean = (words || '').trim();
  if (!clean) return;
  const space = textarea.value.trim() && lang !== 'zh' ? ' ' : '';
  const combined = textarea.value.trimEnd() + space + clean;
  textarea.value = textarea.maxLength >= 0 ? combined.slice(0, textarea.maxLength) : combined;
  textarea.dispatchEvent(new Event('input', {bubbles:true}));
}

// True when the recording carries speech-level energy. Near-silence is what makes a
// transcriber return a confident, invented phrase, so it never reaches one.
function loudEnough(chunks) {
  let sum = 0, count = 0, peak = 0;
  for (const chunk of chunks) {
    for (const sample of chunk) { sum += sample * sample; if (Math.abs(sample) > peak) peak = Math.abs(sample); }
    count += chunk.length;
  }
  if (!count) return false;
  return Math.sqrt(sum / count) >= 0.006 && peak >= 0.04;
}

function encodeWav(chunks, sampleRate) {
  let length = 0;
  for (const c of chunks) length += c.length;
  const targetRate = 16000;
  const ratio = sampleRate / targetRate;
  const outLen = Math.max(1, Math.floor(length / ratio));
  const buffer = new ArrayBuffer(44 + outLen * 2);
  const view = new DataView(buffer);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + outLen * 2, true); writeStr(8, 'WAVE');
  writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, targetRate, true); view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, outLen * 2, true);
  const merged = new Float32Array(length);
  let pos = 0;
  for (const c of chunks) { merged.set(c, pos); pos += c.length; }
  for (let i = 0; i < outLen; i++) {
    const sample = Math.max(-1, Math.min(1, merged[Math.min(length - 1, Math.floor(i * ratio))] || 0));
    view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return new Blob([buffer], {type: 'audio/wav'});
}

// The transcript lands in the textarea and stops there. Sending stays the person's
// action: a transcriber that mishears, or invents words from silence, must never be
// able to post a message on its own.
export function mountVoice(element, textarea, lang = 'en') {
  const t = tFor(lang);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canRecord = Boolean(navigator.mediaDevices?.getUserMedia && (window.AudioContext || window.webkitAudioContext));
  element.replaceChildren();
  const notice = document.createElement('span');
  notice.className = 'hint';
  if (!Recognition && !canRecord) {
    notice.textContent = t.noSpeech;
    element.append(notice);
    return () => {};
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn voice-button';
  const setButton = recording => {
    const label = recording ? t.stop : t.speech;
    button.innerHTML = icon(recording ? 'stop' : 'mic');
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(recording));
    button.title = label;
  };
  setButton(false);
  notice.textContent = t.voicePrivacy;
  const status = document.createElement('span');
  status.className = 'hint';
  status.setAttribute('role','status');
  element.append(button, notice, status);
  // The transcript now stops in the box, so this line is the only instruction the person
  // gets. Name the button actually in front of them: it reads "Get guidance" on the help
  // page, "Get safety steps" in the popup and "Send" in the chat.
  const submitLabel = () => {
    const button = textarea?.form?.querySelector('button[type="submit"], input[type="submit"]');
    const label = (button?.textContent || button?.value || '').trim();
    return label && label.length <= 40 ? label : '';
  };
  let active = null, localRecorder = null, preferLocal = !Recognition, generation = 0;

  async function startLocalRecording(autoNotice) {
    if (!canRecord) { status.textContent = t.micError; return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const chunks = [];
      processor.onaudioprocess = e => { chunks.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
      source.connect(processor);
      processor.connect(ctx.destination);
      const mine = ++generation;
      const stopRecording = async cancel => {
        if (!localRecorder) return;
        localRecorder = null;
        setButton(false);
        try { processor.disconnect(); source.disconnect(); } catch {}
        stream.getTracks().forEach(tr => tr.stop());
        const rate = ctx.sampleRate || 48000;
        try { await ctx.close(); } catch {}
        if (cancel || mine !== generation) return;
        // Transcribers invent a polite phrase ("Thank you.") out of silence, so judge the audio
        // itself rather than the words that come back: a blacklist would reject real speech too.
        if (!loudEnough(chunks)) { status.textContent = t.noHeard; return; }
        status.textContent = t.transcribing;
        try {
          const wav = encodeWav(chunks, rate);
          const res = await fetch('/api/transcribe', {method: 'POST', headers: {'Content-Type': 'audio/wav', 'x-speech-lang': lang}, body: wav});
          if (!res.ok) throw Error();
          const data = await res.json();
          if (mine !== generation) return;
          if (data.text) appendTranscript(textarea, lang, data.text);
          status.textContent = data.text ? t.ready(submitLabel()) : t.noHeard;
        } catch {
          if (mine === generation) status.textContent = t.micError;
        }
      };
      localRecorder = {stop: () => stopRecording(false), abort: () => stopRecording(true)};
      setButton(true);
      status.textContent = autoNotice || t.listen;
    } catch (err) {
      localRecorder = null;
      setButton(false);
      status.textContent = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError' ? t.micDenied : t.micError;
    }
  }

  button.onclick = () => {
    if (localRecorder) { localRecorder.stop(); return; }
    if (active) {
      try {active.stop();} catch {}
      return;
    }
    if (preferLocal) { startLocalRecording(); return; }
    try {
      const recognition = new Recognition();
      active = recognition;
      recognition.lang = locale(lang);
      // Interim results are what make the words appear while they are still being spoken;
      // continuous keeps the session open through the pauses in a sentence, so dictation
      // ends when the person stops it rather than at the first short silence.
      recognition.interimResults = true;
      recognition.continuous = true;
      let failed = false, fallbackStarted = false;
      const baseline = textarea.value;
      let settled = '';
      recognition.onresult = event => {
        if (recognition !== active) return;
        // Rebuild from the whole session: interim text is provisional and gets replaced,
        // so appending each event would stutter the same words into the box repeatedly.
        let finals = '', interim = '';
        for (const result of event.results) {
          if (result.isFinal) finals += result[0].transcript; else interim += result[0].transcript;
        }
        settled = finals;
        showLive(textarea, lang, baseline, (finals + interim).trim());
        status.textContent = finals.trim() ? t.ready(submitLabel()) : t.listen;
      };
      recognition.onerror = error => {
        if (recognition !== active) return;
        failed = true;
        const code = error.error;
        if (code === 'aborted') return;
        // Permission is the one failure recording cannot recover from: asking again would fail the same way.
        if (code === 'not-allowed') { status.textContent = t.micDenied; return; }
        if (code === 'no-speech') { status.textContent = t.noHeard; return; }
        // Everything else (network, service-not-allowed, audio-capture, a provider that simply stops)
        // is recoverable by recording here and transcribing on the server.
        if (canRecord) {
          preferLocal = true;
          fallbackStarted = true;
          active = null;
          try { recognition.abort(); } catch {}
          startLocalRecording(t.localListening);
          return;
        }
        status.textContent = t.micError;
      };
      recognition.onend = () => {
        if (recognition !== active) return;
        active = null;
        setButton(false);
        // Provisional words that never firmed up must not be left in the box as if they had.
        if (settled.trim()) showLive(textarea, lang, baseline, settled.trim());
        if (!failed && !fallbackStarted) status.textContent = settled.trim() ? t.ready(submitLabel()) : t.noHeard;
      };
      recognition.start();
      setButton(true);
      status.textContent = t.listen;
    } catch {
      active = null;
      setButton(false);
      if (canRecord) { preferLocal = true; startLocalRecording(); }
      else status.textContent = t.micError;
    }
  };
  return () => {
    const recognition = active;
    active = null;
    try {recognition?.abort();} catch {}
    if (localRecorder) localRecorder.abort();
  };
}

export function canSpeak() {
  return typeof window !== 'undefined' && Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
}
let currentReading = null;
export function stopGuidance() {
  if (!canSpeak()) return;
  const reading = currentReading;
  currentReading = null;
  window.speechSynthesis.cancel();
  reading?.done?.('stopped');
}
export function speakGuidance(text, lang = 'en', onDone) {
  if (!canSpeak() || !text?.trim()) return false;
  try {
    const synth = window.speechSynthesis;
    stopGuidance();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = locale(lang);
    const localVoices = synth.getVoices().filter(v => v.localService);
    const requested = utterance.lang.toLowerCase();
    const voice = localVoices.find(v => v.lang.toLowerCase() === requested);
    if (voice) utterance.voice = voice;
    currentReading = {utterance,done:onDone};
    function finish(status) {
      if (currentReading?.utterance !== utterance) return;
      currentReading = null;
      onDone?.(status);
    }
    utterance.onend = () => finish('end');
    utterance.onerror = () => finish('error');
    synth.speak(utterance);
    return true;
  } catch {
    currentReading = null;
    onDone?.('error');
    return false;
  }
}
