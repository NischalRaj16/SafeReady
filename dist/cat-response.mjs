// Captain Cat's first reply on the "I need help" result: an AI answer to what the person typed,
// built only from the reviewed guidance, always ending with a pointer to the guidance below.
// Without a connection or a model it falls back to the saved guidance, so the box never stays empty.
import { probeReachable, savedGuidanceLabel } from './reachable.mjs';
import { assess } from './disaster-flow.mjs';
import { detectMood } from './captain-chat.mjs';
import { canSpeak, speakGuidance, stopGuidance } from './connect.mjs';

// The brief fixes this sentence, so it is added by the page rather than asked of the model:
// that way it is present exactly once, worded the same every time, and cannot be dropped or
// reworded by a model that was told to end differently.
export const CLOSING = {
  en: 'Look at Your guidance for more detail.',
  vi: 'Xem phần Hướng dẫn của bạn để biết thêm chi tiết.',
  zh: '請查看「您的指引」了解更多細節。'
};
const TEXT = {
  en: { title: 'Captain Cat’s response', thinking: 'Captain Cat is thinking…', ai: (provider, call) => `AI reply · ${provider} · can be wrong. In immediate danger, call ${call}.`, read: 'Read aloud', stop: 'Stop reading', sent: provider => `${provider} receives your description.` },
  vi: { title: 'Captain Cat trả lời', thinking: 'Captain Cat đang suy nghĩ…', ai: (provider, call) => `Trả lời bằng AI · ${provider} · có thể sai. Khi nguy hiểm, hãy gọi ${call}.`, read: 'Đọc to', stop: 'Dừng đọc', sent: provider => `${provider} nhận mô tả của bạn.` },
  zh: { title: '貓隊長的回覆', thinking: '貓隊長正在思考…', ai: (provider, call) => `AI 回覆 · ${provider} · 可能有誤。遇到立即危險請撥 ${call}。`, read: '朗讀', stop: '停止朗讀', sent: provider => `${provider} 會收到您的描述。` }
};
const CRISIS = {
  en: 'I’m really sorry you are going through this, and I’m glad you told me. If you might act on these thoughts or are in danger, call 119 now. You can also call 1925 any time to talk with someone.',
  vi: 'Mình rất tiếc vì bạn đang phải trải qua điều này, cảm ơn bạn đã nói ra. Nếu bạn có thể làm theo những suy nghĩ đó hoặc đang gặp nguy hiểm, hãy gọi 119 ngay. Bạn cũng có thể gọi 1925 bất cứ lúc nào để nói chuyện với ai đó.',
  zh: '很遺憾你正在經歷這些，謝謝你願意說出來。如果你可能會照著這些想法行動，或正處於危險中，請立即撥打 119。你也可以隨時撥打 1925 與人談談。'
};
const LANGUAGE = { en: 'English', vi: 'Vietnamese', zh: 'Traditional Chinese' };
const key = lang => (lang === 'vi' || lang === 'zh' ? lang : 'en');

// Which service to ask, in order of preference, from what the server says it can reach.
export function pickProvider(reach) {
  if (reach?.groq) return 'groq';
  if (reach?.gemini) return 'gemini';
  if (reach?.localAi) return 'local';
  return null;
}

// Offline or no model: the support line and the first step, from the reviewed guidance.
export function fallbackResponse(result) {
  return [result?.support, result?.steps?.[0]].filter(Boolean).join(' ');
}

export function responseRequest({ lang, draft, result, mood }) {
  const { mode } = assess(result, mood);
  // A message handed over as personal safety (someone following or threatening) was classified with the
  // police steps; the server must use the same steps, or the reply could say 119 while the page says 110.
  const personal = (result?.sources || []).some(s => String(s.url).startsWith('https://english.police.gov.taipei/'));
  return {
    mode: 'respond', language: LANGUAGE[key(lang)], report: String(draft || '').slice(0, 2000),
    reportLanguage: /[\u4e00-\u9fff]/.test(draft || '') ? 'zh' : 'en', state: mode, personal
  };
}

// The last answer, kept so that re-submitting the same description does not ask the model
// again. Pressing "Get guidance" twice on the same words is a repeat, not a new question.
let lastAnswer = null;

export function mountCatResponse(host, { lang = 'en', draft = '', result, mood = '' } = {}) {
  if (!host || !result) return () => {};
  injectStyle();
  const k = key(lang), t = TEXT[k];
  const abort = new AbortController();
  let reading = false;
  host.className = 'cat-response';
  const heading = document.createElement('h3');
  heading.textContent = t.title;
  const body = document.createElement('div');
  body.className = 'cat-response-body';
  const meta = document.createElement('small');
  meta.className = 'cat-response-meta';
  host.replaceChildren(heading, body, meta);

  const thinking = document.createElement('p');
  thinking.className = 'cat-response-thinking';
  thinking.setAttribute('role', 'status');
  thinking.innerHTML = `<span class="cat-dots" aria-hidden="true"><i></i><i></i><i></i></span> `;
  thinking.append(t.thinking);
  body.append(thinking);

  function show(text, metaText) {
    const p = document.createElement('p');
    p.className = 'cat-response-text';
    p.textContent = text;
    const closing = document.createElement('a');
    closing.className = 'cat-response-closing';
    closing.href = '#result-heading';
    closing.textContent = CLOSING[k];
    closing.onclick = event => {
      event.preventDefault();
      const target = document.getElementById('triage') || document.getElementById('result-heading');
      target?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    body.replaceChildren(p, closing);
    meta.textContent = metaText;
    if (canSpeak()) {
      const read = document.createElement('button');
      read.type = 'button';
      read.className = 'text-btn';
      read.textContent = t.read;
      read.onclick = () => {
        if (reading) { stopGuidance(); return; }
        reading = speakGuidance(`${text} ${CLOSING[k]}`, lang, () => { reading = false; read.textContent = t.read; });
        read.textContent = reading ? t.stop : t.read;
      };
      body.append(read);
    }
  }
  const saved = () => show(fallbackResponse(result) || result.clarification || '', savedGuidanceLabel(lang));

  if (detectMood(draft) === 'crisis') { show(CRISIS[k], savedGuidanceLabel(lang)); return () => {}; }

  // A repeat of the description just answered is shown from what we already have.
  const identity = JSON.stringify({ lang: k, ...responseRequest({ lang, draft, result, mood }) });
  if (lastAnswer && lastAnswer.identity === identity) {
    show(lastAnswer.text, lastAnswer.meta);
    return () => { if (reading) stopGuidance(); };
  }

  (async () => {
    try {
      if (!navigator.onLine) throw Error('offline');
      const provider = pickProvider(await probeReachable());
      if (!provider) throw Error('none');
      const timeout = AbortSignal.timeout(15000);
      const request = responseRequest({ lang, draft, result, mood });
      const response = await fetch('/api/assist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.any ? AbortSignal.any([abort.signal, timeout]) : abort.signal,
        body: JSON.stringify({ ...request, provider })
      });
      const data = await response.json();
      if (!response.ok || typeof data.text !== 'string' || !data.text.trim()) throw Error(data.reason || 'model');
      if (abort.signal.aborted) return;
      const name = data.provider || provider;
      const metaText = name === 'Local Guide' ? savedGuidanceLabel(lang) : `${t.ai(name, request.personal ? 110 : 119)} ${t.sent(name)}`;
      lastAnswer = { identity, text: data.text.trim(), meta: metaText };
      show(data.text.trim(), metaText);
    } catch {
      if (!abort.signal.aborted && host.isConnected) saved();
    }
  })();

  return () => { abort.abort(); if (reading) stopGuidance(); };
}

let styled = false;
function injectStyle() {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const s = document.createElement('style');
  s.dataset.module = 'cat-response';
  s.textContent = `
.cat-response{margin:4px 0 14px;padding:14px 16px;border-radius:16px;border:1px solid var(--line);background:var(--panel-soft);color:var(--ink);position:relative}
.cat-response::before{content:"";position:absolute;top:-8px;left:28px;width:14px;height:14px;background:var(--panel-soft);border-left:1px solid var(--line);border-top:1px solid var(--line);transform:rotate(45deg)}
.cat-response h3{margin:0 0 6px;font-size:1rem}
#triage,#result-heading{scroll-margin-top:84px}
.cat-response-text{margin:0 0 8px;font-size:1.05rem;line-height:1.5}
.cat-response-closing{display:inline-block;font-weight:700;margin-bottom:6px}
.cat-response-body .text-btn{display:block;margin-top:4px}
.cat-response-meta{color:var(--muted)}
.cat-response-thinking{margin:0;color:var(--secondary);display:flex;align-items:center;gap:8px}
.cat-dots{display:inline-flex;gap:4px}.cat-dots i{width:7px;height:7px;border-radius:50%;background:var(--primary);animation:cat-dot 1s infinite ease-in-out}
.cat-dots i:nth-child(2){animation-delay:.15s}.cat-dots i:nth-child(3){animation-delay:.3s}
@keyframes cat-dot{0%,80%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
@media (prefers-reduced-motion:reduce){.cat-dots i{animation:none}}
`;
  document.head.append(s);
}
