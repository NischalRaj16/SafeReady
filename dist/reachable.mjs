// What this deployment can actually reach, as the server reports it.
//
// The hosted build has no local model, so a "Local Ollama" option there can only ever
// fail, and the failure is quiet: the request falls back to keyword rules and the reply
// looks like an AI answer. Asking the server once, and offering only what it names, keeps
// the choice honest. The default is deliberately empty rather than optimistic: until the
// probe answers, nothing is promised.
export const reachable = {localAi: false, groq: false, gemini: false, asked: false};

let inFlight = null;

export function probeReachable() {
  if (inFlight) return inFlight;
  inFlight = fetch('/api/assist', {cache: 'no-store'})
    .then(response => (response.ok ? response.json() : null))
    .then(data => { if (data) Object.assign(reachable, data); reachable.asked = true; return reachable; })
    // A failed probe must not promise anything, so the defaults stand and the UI offers
    // only the hosted service, which is what a cold start or a dropped network leaves.
    .catch(() => { reachable.asked = true; return reachable; });
  return inFlight;
}

// The label for a reply that came from guidance saved on the device rather than a model.
export function savedGuidanceLabel(lang) {
  return lang === 'zh' ? '已儲存的指引' : lang === 'vi' ? 'Hướng dẫn đã lưu' : 'Saved guidance';
}
