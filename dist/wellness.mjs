// Private on-device Mood History & Wellness Check-in Tracker (no data leaves the device).
const STORAGE_KEY = 'sr-wellness-log-v1';

export const MOODS = [
  { id: 'calm', label: 'Calm', icon: '🌿', score: 5, color: '#2b8a6e' },
  { id: 'okay', label: 'Okay', icon: '🙂', score: 4, color: '#3c84c8' },
  { id: 'anxious', label: 'Anxious', icon: '😮‍💨', score: 2, color: '#d98a1c' },
  { id: 'stressed', label: 'Stressed', icon: '😤', score: 2, color: '#e06d3b' },
  { id: 'sad', label: 'Sad', icon: '🌧️', score: 2, color: '#6b6584' },
  { id: 'angry', label: 'Angry', icon: '💢', score: 2, color: '#c0392b' },
  { id: 'panic', label: 'Panic', icon: '💓', score: 1, color: '#b82f45' }
];

const HABITS = ['Drank water', '4-4-6 breathing', 'Stepped outside', 'Messaged someone'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function loadWellness(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter(x => x && typeof x.mood === 'string' && Number.isFinite(x.at)) : [];
  } catch { return []; }
}

export function saveMoodEntry(entry, storage = globalThis.localStorage) {
  const meta = MOODS.find(m => m.id === entry?.mood) || MOODS[1];
  const item = {
    id: 'w' + Date.now() + Math.random().toString(36).slice(2, 6),
    mood: meta.id,
    score: Number.isFinite(entry?.score) ? Math.min(5, Math.max(1, Math.round(entry.score))) : meta.score,
    note: String(entry?.note || '').trim().slice(0, 240),
    habits: Array.isArray(entry?.habits) ? entry.habits.filter(h => HABITS.includes(h)) : [],
    at: Number.isFinite(entry?.at) ? entry.at : Date.now()
  };
  const list = [item, ...loadWellness(storage)].slice(0, 120);
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(list)); } catch {}
  return list;
}

export function deleteMoodEntry(id, storage = globalThis.localStorage) {
  const list = loadWellness(storage).filter(x => x.id !== id);
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(list)); } catch {}
  return list;
}

export function wellnessSummary(entries, now = Date.now()) {
  const weekAgo = now - 7 * 86400_000;
  const recent = entries.filter(e => e.at >= weekAgo);
  const avg = recent.length ? Number((recent.reduce((s, e) => s + (e.score || 3), 0) / recent.length).toFixed(1)) : null;
  const counts = {};
  for (const e of recent) counts[e.mood] = (counts[e.mood] || 0) + 1;
  const topMood = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  return { total: entries.length, weekCount: recent.length, avgScore: avg, topMood };
}

export function moodChartSvg(entries) {
  const pts = [...entries].slice(0, 14).reverse();
  if (!pts.length) return '<p class="hint">Log your first check-in above to see your mood trend.</p>';
  const w = 320, h = 110, padX = 16, padY = 16;
  const stepX = pts.length > 1 ? (w - padX * 2) / (pts.length - 1) : 0;
  const coords = pts.map((p, i) => {
    const x = pts.length > 1 ? padX + i * stepX : w / 2;
    const y = h - padY - ((Math.min(5, Math.max(1, p.score || 3)) - 1) / 4) * (h - padY * 2);
    const meta = MOODS.find(m => m.id === p.mood) || MOODS[1];
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), color: meta.color, label: `${meta.label} (${p.score}/5)` };
  });
  const poly = coords.map(c => `${c.x},${c.y}`).join(' ');
  const grid = [1, 3, 5].map(v => {
    const y = (h - padY - ((v - 1) / 4) * (h - padY * 2)).toFixed(1);
    return `<line x1="${padX}" y1="${y}" x2="${w - padX}" y2="${y}" stroke="#dce4e0" stroke-dasharray="3 3"/>`;
  }).join('');
  return `<svg class="wellness-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Recent mood score trend">
    ${grid}
    ${coords.length > 1 ? `<polyline fill="none" stroke="#0b5d64" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}"/>` : ''}
    ${coords.map(c => `<circle cx="${c.x}" cy="${c.y}" r="5" fill="${c.color}" stroke="#fff" stroke-width="1.5"><title>${esc(c.label)}</title></circle>`).join('')}
  </svg>`;
}

export function mountWellness(host) {
  let selectedMood = 'calm';
  let entries = loadWellness();

  function draw() {
    const sum = wellnessSummary(entries);
    const topMeta = MOODS.find(m => m.id === sum.topMood);
    host.innerHTML = `<div class="wellness-grid">
      <section class="card stack" aria-labelledby="wl-checkin-title">
        <h2 id="wl-checkin-title">Daily wellness check-in</h2>
        <p class="hint">Stored only on this device. Track how you feel and what helps.</p>
        <div class="wl-moods" role="radiogroup" aria-label="How are you feeling?">
          ${MOODS.map(m => `<button type="button" class="chip wl-mood-btn ${selectedMood === m.id ? 'active' : ''}" data-mood="${m.id}" aria-pressed="${selectedMood === m.id}">${m.icon} ${esc(m.label)}</button>`).join('')}
        </div>
        <label class="stack"><span>Optional note</span>
          <input type="text" id="wl-note" class="field" maxlength="240" placeholder="e.g. Took a short walk, feeling steadier">
        </label>
        <div class="wl-habits" aria-label="Helpful habits today">
          ${HABITS.map(h => `<label class="wl-habit"><input type="checkbox" value="${esc(h)}"> <span>${esc(h)}</span></label>`).join('')}
        </div>
        <div class="inline">
          <button type="button" class="btn btn-primary" id="wl-save">Save check-in</button>
          <button type="button" class="btn" id="wl-talk">Talk to Captain Cat</button>
        </div>
        <p class="hint" id="wl-status" role="status"></p>
      </section>

      <section class="card stack" aria-labelledby="wl-trend-title">
        <h2 id="wl-trend-title">7-day mood overview</h2>
        <div class="wl-stats">
          <div><small>Check-ins (7d)</small><strong>${sum.weekCount}</strong></div>
          <div><small>Average mood</small><strong>${sum.avgScore !== null ? sum.avgScore + ' / 5' : '—'}</strong></div>
          <div><small>Most common</small><strong>${topMeta ? topMeta.icon + ' ' + esc(topMeta.label) : '—'}</strong></div>
        </div>
        ${moodChartSvg(entries)}
      </section>

      <section class="card stack wl-history-card" aria-labelledby="wl-history-title">
        <div class="inline" style="justify-content:space-between;align-items:center">
          <h2 id="wl-history-title">Mood history (${entries.length})</h2>
          ${entries.length ? '<button type="button" class="btn" id="wl-clear">Clear all</button>' : ''}
        </div>
        <ul class="wl-list">
          ${!entries.length ? '<li class="hint">No check-ins saved yet.</li>' : entries.slice(0, 20).map(e => {
            const meta = MOODS.find(m => m.id === e.mood) || MOODS[1];
            const when = new Date(e.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            return `<li class="wl-item">
              <span class="wl-badge" style="background:${meta.color}20;color:${meta.color}">${meta.icon} ${esc(meta.label)}</span>
              <div class="wl-item-body">
                <small>${esc(when)}${e.habits?.length ? ' · ' + esc(e.habits.join(', ')) : ''}</small>
                ${e.note ? `<p>${esc(e.note)}</p>` : ''}
              </div>
              <button type="button" class="btn wl-del" data-del="${esc(e.id)}" aria-label="Delete check-in">✕</button>
            </li>`;
          }).join('')}
        </ul>
      </section>
    </div>`;

    host.querySelectorAll('[data-mood]').forEach(btn => {
      btn.onclick = () => { selectedMood = btn.dataset.mood; draw(); };
    });
    host.querySelector('#wl-save').onclick = () => {
      const note = host.querySelector('#wl-note').value;
      const habits = [...host.querySelectorAll('.wl-habit input:checked')].map(i => i.value);
      entries = saveMoodEntry({ mood: selectedMood, note, habits });
      draw();
      const st = host.querySelector('#wl-status');
      if (st) st.textContent = 'Check-in saved on this device.';
    };
    host.querySelector('#wl-talk').onclick = () => {
      const meta = MOODS.find(m => m.id === selectedMood) || MOODS[1];
      window.__openCaptainChat?.(selectedMood === 'calm' || selectedMood === 'okay' ? '' : `I feel ${meta.label.toLowerCase()}`);
    };
    host.querySelector('#wl-clear')?.addEventListener('click', () => {
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
      entries = [];
      draw();
    });
    host.querySelectorAll('[data-del]').forEach(btn => {
      btn.onclick = () => { entries = deleteMoodEntry(btn.dataset.del); draw(); };
    });
  }

  draw();
  return () => {};
}
