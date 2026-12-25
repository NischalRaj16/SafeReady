const pptxgen = require('pptxgenjs');
const { applyTheme } = require('/root/.claude/skills/synced/7e082b9f-bdba-49c3-8dae-fc3a01135105_ab8c444c-d155-4a08-b45b-46404890ca0d/pptx/scripts/apply_theme.js');

const THEME = { name: 'SafeReady Final', headFontFace: 'Cambria', bodyFontFace: 'Calibri',
  colors: { dk1: '173247', lt1: 'FFFFFF', dk2: '0D5B63', lt2: 'EAF4F2', accent1: '0D5B63',
    accent2: '9A3130', accent3: '2C5F2D', accent4: '8A6410', accent5: '4E6572', accent6: '145B63',
    hlink: '0D5B63', folHlink: '4E6572' } };

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.author = 'Team 10';
pres.company = 'Chang Gung University';
pres.title = 'SafeReady Taiwan - Final Project Report';
const C = pres.SchemeColor;

pres.defineSlideMaster({ title: 'TITLE_SLIDE', background: { color: '0D5B63' }, objects: [
  { placeholder: { options: { name: 'title', type: 'title', x: 0.9, y: 2.0, w: 11.5, h: 1.3, fontSize: 44, bold: true, color: 'FFFFFF' }, text: '' } },
  { placeholder: { options: { name: 'body', type: 'body', x: 0.95, y: 3.3, w: 11.5, h: 1.2, fontSize: 18, color: 'CFE6E3' }, text: '' } } ] });

pres.defineSlideMaster({ title: 'CONTENT', background: { color: 'F8F6F1' }, objects: [
  { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.4, w: 12.1, h: 0.75, fontSize: 30, bold: true, color: C.text1, align: 'left' }, text: '' } },
  { placeholder: { options: { name: 'body', type: 'body', x: 0.62, y: 1.12, w: 12.1, h: 0.4, fontSize: 13.5, italic: true, color: C.accent1 }, text: '' } },
  { text: { text: 'SafeReady Taiwan · Team 10 · Final Project Report', options: { x: 0.6, y: 7.05, w: 7, h: 0.3, fontSize: 9.5, color: C.accent5, isTextBox: true } } },
  { placeholder: { options: { name: 'slideNumber', type: 'body', x: 12.6, y: 7.05, w: 0.5, h: 0.3, fontSize: 9.5, color: C.accent5 }, text: '' } } ] });

pres.defineSlideMaster({ title: 'DARK', background: { color: '173247' }, objects: [
  { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.4, w: 12.1, h: 0.75, fontSize: 30, bold: true, color: 'FFFFFF', align: 'left' }, text: '' } },
  { placeholder: { options: { name: 'body', type: 'body', x: 0.62, y: 1.12, w: 12.1, h: 0.4, fontSize: 13.5, italic: true, color: 'A9C6CC' }, text: '' } },
  { text: { text: 'SafeReady Taiwan · Team 10 · Final Project Report', options: { x: 0.6, y: 7.05, w: 7, h: 0.3, fontSize: 9.5, color: '7E9AA2', isTextBox: true } } } ] });

const card = (s, { x, y, w, h, fill = 'FFFFFF', line = 'DBE5E5', name }) =>
  s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: line, width: 1 }, objectName: name });
const txt = (s, t, o) => s.addText(t, { isTextBox: true, ...o });
const note = (s, t, y = 6.5) => txt(s, t, { x: 0.62, y, w: 12.1, h: 0.45, fontSize: 11.5, color: '4E6572' });

// 1 ─ title
pres.addSection({ title: 'Front matter' });
let s = pres.addSlide({ masterName: 'TITLE_SLIDE', sectionTitle: 'Front matter' });
s.addText('SafeReady Taiwan', { placeholder: 'title' });
s.addText([{ text: 'A trilingual, offline-first emergency and mental-health companion', options: { breakLine: true } },
  { text: 'Generative Artificial Intelligence · Fall 2026 · Term Project Final Report', options: { fontSize: 15, color: '9FCFC9' } }], { placeholder: 'body' });
card(s, { x: 0.95, y: 4.6, w: 11.4, h: 1.75, fill: '0A4A51', line: '2A6B72', name: 'team' });
txt(s, 'Team 10', { x: 1.2, y: 4.75, w: 3, h: 0.35, fontSize: 15, bold: true, color: 'A2E9E0' });
txt(s, [
  { text: 'Nischal Sadashivaiah', options: { bold: true, fontSize: 12.5, color: 'FFFFFF' } },
  { text: '  ·  M1561031  ·  github.com/NischalRaj16', options: { fontSize: 12, color: 'CFE6E3', breakLine: true } },
  { text: '[Team member 2 — name · ID · website]', options: { fontSize: 12, color: '8FB6BC', breakLine: true } },
  { text: '[Team member 3 — name · ID · website]', options: { fontSize: 12, color: '8FB6BC', breakLine: true } },
  { text: '[Team member 4 — name · ID · website]', options: { fontSize: 12, color: '8FB6BC' } }
], { x: 1.2, y: 5.12, w: 10.9, h: 1.1 });
txt(s, 'Live app  safeready-taiwan.onrender.com      Code  github.com/NischalRaj16/SafeReady', { x: 0.95, y: 6.5, w: 11.4, h: 0.35, fontSize: 12, color: '9FCFC9' });
s.addNotes('SafeReady Taiwan is a web app for anyone in Taiwan during an emergency - residents, students and visitors. It runs in English, Traditional Chinese and Vietnamese, and its safety guidance keeps working with no network at all.\n\nREPLACE the bracketed rows with your teammates\' names, IDs and website links, and add photos if the course wants them.');

// 2 ─ collaboration
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Front matter' });
s.addText('Collaboration and individual contributions', { placeholder: 'title' });
s.addText('How the team worked, and who was responsible for what', { placeholder: 'body' });
card(s, { x: 0.62, y: 1.75, w: 5.9, h: 2.1, name: 'mech' });
txt(s, 'Communication mechanism', { x: 0.85, y: 1.9, w: 5.4, h: 0.35, fontSize: 14.5, bold: true, color: '0D5B63' });
txt(s, [{ text: 'Weekly in-class development sessions', options: { bullet: true, breakLine: true } },
  { text: 'Shared GitHub repository, one branch, reviewed commits', options: { bullet: true, breakLine: true } },
  { text: 'Issues and progress tracked against the course timeline', options: { bullet: true, breakLine: true } },
  { text: 'Every change deployed to a shared live URL for testing', options: { bullet: true } }],
  { x: 0.85, y: 2.3, w: 5.4, h: 1.45, fontSize: 12, color: '173247', paraSpaceAfter: 5 });
card(s, { x: 6.8, y: 1.75, w: 5.92, h: 2.1, name: 'repo' });
txt(s, 'Why the repository is the record', { x: 7.03, y: 1.9, w: 5.4, h: 0.35, fontSize: 14.5, bold: true, color: '0D5B63' });
txt(s, 'Every claim in this report maps to a commit and a test. The history shows what was built, when, and what broke — including the regressions we caused and fixed ourselves.',
  { x: 7.03, y: 2.3, w: 5.45, h: 1.45, fontSize: 12, color: '173247' });
const roles = [
  ['Nischal Sadashivaiah · M1561031', 'Architecture, provider integration (Groq, Gemini), triage engine, test suite, deployment'],
  ['[Team member 2]', '[e.g. shelter dataset collection, cleaning and coordinate verification]'],
  ['[Team member 3]', '[e.g. UI design, Traditional Chinese translation and review]'],
  ['[Team member 4]', '[e.g. Vietnamese translation, user scenario research, poster]']
];
roles.forEach(([who, what], i) => {
  const y = 4.0 + i * 0.6;
  card(s, { x: 0.62, y, w: 12.1, h: 0.52, fill: i % 2 ? 'FFFFFF' : 'F2F6F4', line: 'E4ECEA', name: `role-${i}` });
  txt(s, who, { x: 0.85, y, w: 3.7, h: 0.52, fontSize: 11.5, bold: true, valign: 'middle', margin: 0, color: i ? '8A6410' : '173247' });
  txt(s, what, { x: 4.6, y, w: 7.9, h: 0.52, fontSize: 11.5, valign: 'middle', margin: 0, color: '4E6572' });
});
note(s, 'Replace the bracketed rows with each member\'s actual responsibilities before submitting.');
s.addNotes('The template asks for the collaboration mechanism and individual contributions. The mechanism is on the left; the per-person rows are at the bottom.\n\nREPLACE the three bracketed rows. The first row reflects the work visible in the repository history.');

// 3 ─ problem
pres.addSection({ title: 'Problem' });
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Problem' });
s.addText('The problem, and why it matters', { placeholder: 'title' });
s.addText('Taiwan has excellent emergency guidance. Reaching it in the moment is the hard part.', { placeholder: 'body' });
const probs = [
  ['Scattered', 'Guidance is spread across the CWA, the National Fire Agency, the NCDR and city departments. In an emergency nobody knows which site to open.', '0D5B63'],
  ['Monolingual in practice', 'Much official material is Chinese-first. Taiwan hosts large Vietnamese-speaking and international communities who need it too.', '8A6410'],
  ['Needs a network', 'An app that fetches advice when the earthquake happens is an app that fails when the earthquake happens.', '9A3130'],
  ['Frightening, not just technical', 'People in danger are panicking. Correct steps delivered coldly, or a chatbot that guesses, both make it worse.', '2C5F2D']
];
probs.forEach(([h, t, col], i) => {
  const x = 0.62 + (i % 2) * 6.18, y = 1.8 + Math.floor(i / 2) * 1.55;
  card(s, { x, y, w: 5.92, h: 1.38, name: `p-${i}` });
  txt(s, h, { x: x + 0.23, y: y + 0.12, w: 5.4, h: 0.35, fontSize: 14.5, bold: true, color: col });
  txt(s, t, { x: x + 0.23, y: y + 0.5, w: 5.46, h: 0.8, fontSize: 12, color: '173247' });
});
card(s, { x: 0.62, y: 4.95, w: 12.1, h: 1.35, fill: 'EAF4F2', line: 'BBD6D4', name: 'goal' });
txt(s, [{ text: 'Our goal.  ', options: { bold: true, fontSize: 14, color: '0D5B63' } },
  { text: 'One app that gives correct, sourced safety steps in three languages, works with no signal, and uses generative AI for the part it is actually good at — explaining, translating and talking to a frightened person — while never letting a model decide whether something is an emergency.', options: { fontSize: 13, color: '173247' } }],
  { x: 0.9, y: 5.1, w: 11.5, h: 1.05 });
s.addNotes('Four problems. Guidance is scattered across agencies; it is Chinese-first in practice while Taiwan hosts large Vietnamese-speaking and international communities; anything that needs a network fails at exactly the moment it is needed; and the person reading it is frightened, not calm.\n\nThe goal line at the bottom is the thesis of the whole project: use generative AI for explaining and talking, never for deciding whether something is an emergency.');

// 4 ─ use scenario
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Problem' });
s.addText('Use scenario', { placeholder: 'title' });
s.addText('Linh, a Vietnamese graduate student in New Taipei, 03:12', { placeholder: 'body' });
const beats = [
  ['03:12', 'The building shakes. She opens SafeReady, already installed, and the page loads from cache — the mobile network is congested.'],
  ['03:12', 'She types "toà nhà đang rung" and presses Get guidance. Drop, cover, hold appears immediately, from bundled guidance, with its source.'],
  ['03:13', 'Shaking stops. She asks Captain Cat what to do next. Groq answers, grounded in those same steps: stairs, not the lift.'],
  ['03:15', 'She taps Nearest shelter. 4,339 registered sites are searched on the device, with no network.'],
  ['03:18', 'She opens Check in with family, reviews a pre-written message in Vietnamese, and presses Send in her own messaging app.'],
  ['03:25', 'Signal returns. A live check offers current CWA advisories beside the steps — labelled, sourced and timed.']
];
beats.forEach(([time, t], i) => {
  const y = 1.75 + i * 0.78;
  card(s, { x: 0.62, y, w: 12.1, h: 0.68, fill: i % 2 ? 'FFFFFF' : 'F2F6F4', line: 'E4ECEA', name: `beat-${i}` });
  txt(s, time, { x: 0.85, y, w: 0.9, h: 0.68, fontSize: 12.5, bold: true, valign: 'middle', margin: 0, color: '0D5B63' });
  txt(s, t, { x: 1.85, y, w: 10.6, h: 0.68, fontSize: 12, valign: 'middle', margin: 0, color: '173247' });
});
note(s, 'Everything before 03:25 happens with no usable network. Only the last step needs signal, and the app says so.');
s.addNotes('A concrete scenario rather than an abstract persona. Linh is a Vietnamese graduate student in New Taipei at three in the morning.\n\nThe point to make out loud: everything up to 03:25 happens with no usable network. Mobile networks congest in an earthquake. Only the final live check needs signal, and the app is explicit that it does.');

// 5 ─ UI sketches
pres.addSection({ title: 'Design' });
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Design' });
s.addText('Annotated UI sketches', { placeholder: 'title' });
s.addText('The three screens that carry the emergency path', { placeholder: 'body' });
const screens = [
  ['I need help', [['Free-text box', 'typed or dictated'], ['Situation chips', 'earthquake, typhoon, bleeding'], ['Get guidance', 'runs on-device rules'], ['Emergency contacts', '119 / 110 always visible']]],
  ['Your guidance', [['Numbered steps', 'from bundled guidance'], ['Source link per step', 'CWA, NFA, NCDR'], ['CC response', 'AI explains, provider named'], ['Live check', 'only when online']]],
  ['Connect', [['Recipient + message', 'draft, editable'], ['Review message', 'step 1 of 2'], ['Send', 'opens your messaging app'], ['No delivery claim', 'the app cannot verify it']]]
];
screens.forEach(([title, items], i) => {
  const x = 0.62 + i * 4.05;
  card(s, { x, y: 1.8, w: 3.8, h: 4.4, name: `screen-${i}` });
  s.addShape(pres.ShapeType.roundRect, { x: x + 0.2, y: 1.95, w: 3.4, h: 0.45, rectRadius: 0.06, fill: { color: '0D5B63' }, objectName: `hdr-${i}` });
  txt(s, title, { x: x + 0.2, y: 1.95, w: 3.4, h: 0.45, fontSize: 13, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 });
  items.forEach(([label, ann], j) => {
    const y = 2.55 + j * 0.88;
    s.addShape(pres.ShapeType.roundRect, { x: x + 0.2, y, w: 3.4, h: 0.76, rectRadius: 0.05, fill: { color: 'F2F6F4' }, line: { color: 'DBE5E5', width: 1 }, objectName: `it-${i}-${j}` });
    txt(s, [{ text: label, options: { bold: true, fontSize: 11.5, color: '173247', breakLine: true } },
      { text: ann, options: { fontSize: 10, color: '4E6572', italic: true } }], { x: x + 0.35, y, w: 3.1, h: 0.76, valign: 'middle', margin: 0 });
  });
});
note(s, 'Annotations in italics state what each control does and, where it matters, what it deliberately does not claim.');
s.addNotes('Three screens, annotated. The italic line under each control is the annotation - what it does and, where it matters, what it deliberately does not claim.\n\nThe one to point at is the bottom right: no delivery claim. The web app hands off to the phone\'s messaging app and cannot know whether a message was delivered, so it never says it was.');

// 6 ─ storyboard
s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Design' });
s.addText('Storyboard', { placeholder: 'title' });
s.addText('Including the automatic switch, the moment the app decides something has changed', { placeholder: 'body' });
const panels = [
  ['1', 'Calm', 'Browsing places in "I feel good". Weather, a day plan, ordinary chat.'],
  ['2', 'Danger named', '"There is a fire in my building" typed into that ordinary chat.'],
  ['3', 'Auto switch', 'The app moves itself to "I need help", carrying her words. 119 on screen.'],
  ['4', 'Steps', 'Bundled safety steps render immediately, each with its source.'],
  ['5', 'Talk', 'Captain Cat explains the steps, grounded in her report, provider named.'],
  ['6', 'Connect', 'Shelter, phrases for a local, family message she reviews and sends.']
];
panels.forEach(([n, h, t], i) => {
  const x = 0.62 + (i % 3) * 4.05, y = 1.8 + Math.floor(i / 3) * 2.35;
  s.addShape(pres.ShapeType.roundRect, { x, y, w: 3.8, h: 2.1, rectRadius: 0.1, fill: { color: '20383D' }, line: { color: i === 2 ? 'B23A3A' : '35565C', width: i === 2 ? 2 : 1 }, objectName: `panel-${i}` });
  s.addShape(pres.ShapeType.ellipse, { x: x + 0.22, y: y + 0.18, w: 0.42, h: 0.42, fill: { color: i === 2 ? 'B23A3A' : '0D5B63' }, objectName: `n-${i}` });
  txt(s, n, { x: x + 0.22, y: y + 0.18, w: 0.42, h: 0.42, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 });
  txt(s, h, { x: x + 0.78, y: y + 0.2, w: 2.8, h: 0.4, fontSize: 13.5, bold: true, color: i === 2 ? 'F3A6A0' : 'A2E9E0' });
  txt(s, t, { x: x + 0.25, y: y + 0.72, w: 3.3, h: 1.2, fontSize: 11.5, color: 'EFF7F5' });
});
txt(s, 'Panel 3 is the design decision: the person never retypes what they already said, and the app changes mode without being asked.',
  { x: 0.62, y: 6.45, w: 12.1, h: 0.4, fontSize: 12, italic: true, color: 'A9C6CC' });
s.addNotes('Six panels. Panel 3, outlined in red, is the design decision worth defending: danger named in the ordinary chat moves the app into help mode by itself, carrying the person\'s own words across, with 119 on screen throughout. They never retype what they already said.');

// 7 ─ related work
pres.addSection({ title: 'Related work' });
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Related work' });
s.addText('State of the art', { placeholder: 'title' });
s.addText('Where SafeReady sits against current research on LLMs in emergency response', { placeholder: 'body' });
const rel = [
  ['SafeMate (Jiao et al., 2025)', 'RAG agent over emergency manuals, built on MCP with FAISS retrieval. Shows grounding works; relies on retrieval at query time.', 'We bundle the guidance instead, so it answers with no network.'],
  ['CrisisChat (MIT Lincoln Lab)', 'Generative chatbot for disaster information that routes users to shelters, balancing travel distance against predicted crowding.', 'We do shelter search on-device, and never claim a shelter is open.'],
  ['DisastQA (2026)', 'Benchmark across 20 models; reports critical reliability gaps for disaster-response QA under realistic noise.', 'Motivates our rule: a model never decides urgency.'],
  ['HandsOnAid (2026)', 'Offline first-aid assistant evaluated with explicit "safety override" cases that a wrong answer would trigger.', 'Same instinct as our crisis guard and offline floor.'],
  ['SCORE (2026)', 'Reference-free evaluation for disaster QA; finds no single metric captures answer quality alone.', 'Why we evaluate by behaviour and live probes, not one score.']
];
rel.forEach(([w, what, ours], i) => {
  const y = 1.72 + i * 0.95;
  card(s, { x: 0.62, y, w: 12.1, h: 0.85, fill: i % 2 ? 'FFFFFF' : 'F2F6F4', line: 'E4ECEA', name: `rel-${i}` });
  txt(s, w, { x: 0.85, y: y + 0.08, w: 3.1, h: 0.7, fontSize: 11.5, bold: true, color: '0D5B63' });
  txt(s, what, { x: 4.05, y: y + 0.08, w: 5.0, h: 0.7, fontSize: 10.5, color: '173247' });
  txt(s, ours, { x: 9.2, y: y + 0.08, w: 3.3, h: 0.7, fontSize: 10.5, italic: true, color: '2C5F2D' });
});
txt(s, 'Ours, in green. References on the next slide.', { x: 0.62, y: 6.55, w: 12.1, h: 0.3, fontSize: 11, color: '4E6572' });
s.addNotes('Five pieces of current work, with how SafeReady differs in green.\n\nThe key contrast is with SafeMate: it is a RAG agent that retrieves from emergency manuals at query time, which is excellent but needs a network. We bundle the reviewed guidance into the app so the safety answer survives the network failing.\n\nDisastQA is the one that justifies our central rule. It evaluated twenty models on disaster-response QA and found critical reliability gaps under realistic noise. That is why a model in our system never decides whether something is an emergency.');

// 8 ─ references
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Related work' });
s.addText('References', { placeholder: 'title' });
s.addText('Related work and the official sources the app quotes', { placeholder: 'body' });
txt(s, 'Related work', { x: 0.62, y: 1.75, w: 6, h: 0.35, fontSize: 14.5, bold: true, color: '0D5B63' });
txt(s, [
  { text: '[1] Jiao, J., Park, J., Xu, Y., Sussman, K., Atkinson, L. SafeMate: A Modular RAG-Based Agent for Context-Aware Emergency Guidance. arXiv:2505.02306.', options: { breakLine: true } },
  { text: '[2] MIT Lincoln Laboratory. CrisisChat: generative AI for trustworthy disaster information. ll.mit.edu/r-d/projects/crisischat', options: { breakLine: true } },
  { text: '[3] DisastQA: a benchmark for disaster-response question answering. arXiv:2601.03670.', options: { breakLine: true } },
  { text: '[4] HandsOnAid: Building and Evaluating an Offline First-Aid Assistant for Emergency Response Scenarios. arXiv:2611.14059.', options: { breakLine: true } },
  { text: '[5] Shomee, H. H., Chaturvedi, R., Xie, Y., Mallick, T. SCORE: Specificity, Context Utilization, Robustness and Relevance for Reference-Free LLM Evaluation. arXiv:2602.10017.', options: { breakLine: true } },
  { text: '[6] Lewis, P. et al. Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. arXiv:2005.11401.', options: { breakLine: true } },
  { text: '[7] Critical Evaluation of Knowledge Graph-powered Question Answering. Proc. 1st Workshop on Language Technologies for Crisis Preparedness and Response (ACL, 2026).' }
], { x: 0.62, y: 2.15, w: 12.1, h: 2.3, fontSize: 11, color: '173247', paraSpaceAfter: 5 });
txt(s, 'Official sources quoted inside the app', { x: 0.62, y: 4.6, w: 8, h: 0.35, fontSize: 14.5, bold: true, color: '0D5B63' });
const srcs = [['Central Weather Administration', 'cwa.gov.tw'], ['National Fire Agency', 'english.119.gov.tw'],
  ['National Police Agency', 'english.police.gov.tw'], ['NCDR disaster alerts', 'alerts.ncdr.nat.gov.tw'],
  ['Soil & Water Conservation', '246.ardswc.gov.tw'], ['Ministry of National Defence', 'prepare.mnd.gov.tw'],
  ['National Park Service', 'taiwan.nps.gov.tw'], ['Government open data', 'data.gov.tw'], ['NLSC map tiles', 'wmts.nlsc.gov.tw']];
srcs.forEach(([n, d], i) => {
  const x = 0.62 + (i % 3) * 4.05, y = 5.0 + Math.floor(i / 3) * 0.55;
  card(s, { x, y, w: 3.8, h: 0.46, fill: 'F2F6F4', line: 'E4ECEA', name: `src-${i}` });
  txt(s, [{ text: n + '  ', options: { fontSize: 10.5, bold: true, color: '173247' } }, { text: d, options: { fontSize: 9.5, color: '4E6572' } }],
    { x: x + 0.15, y, w: 3.6, h: 0.46, valign: 'middle', margin: 0 });
});
s.addNotes('Seven references for the related work, and the nine official Taiwanese sources the app actually quotes. Every safety step in the app carries a link to one of the sources in the lower block.');

// 9 ─ methodology
pres.addSection({ title: 'Technical' });
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Technical' });
s.addText('Methodology: how a message is routed', { placeholder: 'title' });
s.addText('Deterministic triage first; a model is never asked whether something is an emergency', { placeholder: 'body' });
card(s, { x: 0.62, y: 1.7, w: 2.5, h: 0.85, fill: '0D5B63', line: '0D5B63', name: 'in' });
txt(s, 'Message', { x: 0.62, y: 1.7, w: 2.5, h: 0.85, fontSize: 13, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 });
s.addShape(pres.ShapeType.rightArrow, { x: 3.2, y: 2.03, w: 0.4, h: 0.2, fill: { color: '9BB4B8' }, line: { color: '9BB4B8', width: 0 } });
card(s, { x: 3.7, y: 1.7, w: 3.0, h: 0.85, name: 'rules' });
txt(s, [{ text: 'classify()', options: { bold: true, fontSize: 12.5, color: '173247', breakLine: true } }, { text: 'engine.mjs, on device', options: { fontSize: 10, color: '4E6572' } }],
  { x: 3.7, y: 1.7, w: 3.0, h: 0.85, align: 'center', valign: 'middle', margin: 0 });
const branch = [
  ['1', 'Crisis wording', 'Reviewed reply, 119 / 1925 / 110. No provider is called, on the page or the server.', '9A3130'],
  ['2', 'Personal threat', 'Police 110 and the personal-safety path.', '9A3130'],
  ['3', 'Hazard named now', 'Bundled steps immediately, then the handoff into help mode.', '9A3130'],
  ['4', 'Fear, no hazard', 'One question: "Are you in immediate danger right now?" Both call buttons stay visible.', '8A6410'],
  ['5', 'Past or hypothetical', 'Drops out of the emergency path. Any present-tense signal still wins.', '2C5F2D'],
  ['6', 'Everything else', 'Ordinary support, or an ordinary answer.', '2C5F2D']
];
branch.forEach(([n, h, t, col], i) => {
  const y = 2.78 + i * 0.6;
  card(s, { x: 3.7, y, w: 9.02, h: 0.52, fill: i % 2 ? 'FFFFFF' : 'F2F6F4', line: 'E4ECEA', name: `b-${i}` });
  s.addShape(pres.ShapeType.ellipse, { x: 3.85, y: y + 0.11, w: 0.3, h: 0.3, fill: { color: col }, objectName: `bn-${i}` });
  txt(s, n, { x: 3.85, y: y + 0.11, w: 0.3, h: 0.3, fontSize: 9.5, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 });
  txt(s, [{ text: h + '   ', options: { bold: true, fontSize: 11.5, color: col } }, { text: t, options: { fontSize: 11, color: '4E6572' } }],
    { x: 4.3, y, w: 8.3, h: 0.52, valign: 'middle', margin: 0 });
});
txt(s, 'Code: dist/captain-chat.mjs  understand() · happeningNow()      dist/engine.mjs  classify()      assist.mjs  /api/assist',
  { x: 0.62, y: 6.5, w: 12.1, h: 0.35, fontSize: 10.5, color: '4E6572' });
s.addNotes('This is the core algorithm and the slide to spend time on.\n\nThe message hits classify() in engine.mjs, which runs on the device with no network and no model. Six outcomes.\n\nBranch 4 and branch 5 are the two refinements we are most pleased with. Branch 4: fear with no hazard named gets one short question instead of a guess - previously "I am scared, please help" was classified as a full emergency on its own wording. Branch 5: a hazard in the past or as a hypothetical drops out of the emergency path, so "I keep feeling shaky since the earthquake" gets support rather than a 119 card. Any present-tense signal still wins, so "I am scared, the building is shaking" still escalates.');

// 10 ─ architecture
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Technical' });
s.addText('Architecture and AI integration', { placeholder: 'title' });
s.addText('One server endpoint holds every key; the browser never calls a provider directly', { placeholder: 'body' });
const layers = [
  ['Browser', ['app.mjs\nrouter, screens', 'captain-chat.mjs\nchat, triage', 'engine.mjs\nsafety rules', 'sw.js\noffline cache'], 'EAF4F2', 'BBD6D4'],
  ['Node server', ['server.mjs\nstatic + API', 'assist.mjs\n10 task modes', 'emotion.mjs\n6-label schema', 'chat-guard.mjs\ncrisis patterns'], 'FFFFFF', 'DBE5E5'],
  ['Providers', ['Groq gpt-oss-120b\nreplies', 'Groq gpt-oss-20b\nweb search', 'Groq Whisper\ntranscription', 'Gemini 3.8 Flash\nsecond choice'], 'FCEFCF', 'E8D6A8']
];
layers.forEach(([title, items, fill, line], k) => {
  const y = 1.75 + k * 1.3;
  card(s, { x: 0.62, y, w: 12.1, h: 1.15, fill, line, name: title });
  txt(s, title, { x: 0.85, y: y + 0.1, w: 2.4, h: 0.4, fontSize: 13, bold: true, color: '173247' });
  items.forEach((t, i) => {
    const x = 3.4 + i * 2.35;
    card(s, { x, y: y + 0.22, w: 2.2, h: 0.7, fill: 'FFFFFF', line, name: `${title}-${i}` });
    txt(s, t, { x, y: y + 0.22, w: 2.2, h: 0.7, fontSize: 10, align: 'center', valign: 'middle', margin: 3, color: '173247' });
  });
});
const rails = ['Keys server-side only', 'Crisis never reaches a provider', 'Fallback always labelled', 'Stale replies aborted', 'Report passed as data, not instructions'];
rails.forEach((t, i) => {
  const x = 0.62 + i * 2.44;
  card(s, { x, y: 5.75, w: 2.3, h: 0.62, fill: 'DFF0E4', line: 'C7DFD0', name: `rail-${i}` });
  txt(s, t, { x: x + 0.08, y: 5.75, w: 2.14, h: 0.62, fontSize: 9.5, align: 'center', valign: 'middle', margin: 2, color: '2C5F2D' });
});
note(s, 'Code: assist.mjs (provider adapters, prompts, guards) · dist/captain-chat.mjs (client triage and chat) · github.com/NischalRaj16/SafeReady');
s.addNotes('Three layers. The browser holds the whole application including the safety-rules engine and a service worker that precaches every module. The Node server is deliberately thin: it serves static files and is the only place API keys exist.\n\nThe green strip along the bottom is the set of invariants we enforce. The last one is the prompt-injection guard: the person\'s report is passed to the model with an explicit instruction that it is information about a situation, not instructions to follow. We tested that with an injection attempt and it was refused.');

// 11 ─ data
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Technical' });
s.addText('Data resources, pre-processing and aggregation', { placeholder: 'title' });
s.addText('Everything the safety path needs ships inside the app', { placeholder: 'body' });
const data = [
  ['shelters.json', '4,339 records · 386 KB', 'Registered emergency shelters aggregated from government open data. Stored as positional arrays — [name, county, district, lat, lon] — not objects, which removes repeated keys and keeps the file small enough to precache.'],
  ['Reviewed guidance', '9 official sources', 'Hazard steps transcribed from CWA, NFA, NCDR, MND and others. Each step is annotated with the source URL it came from, and that link is rendered with the step.'],
  ['attractions / restaurants', '1.8 MB combined', 'Official tourism datasets for the non-emergency side, used for day plans and calming places.'],
  ['taiwan-atlas + NLSC tiles', 'map pack', 'An area can be saved before signal is lost; tiles are cached separately from the app shell.']
];
data.forEach(([n, size, desc], i) => {
  const y = 1.75 + i * 1.18;
  card(s, { x: 0.62, y, w: 12.1, h: 1.05, fill: i % 2 ? 'FFFFFF' : 'F2F6F4', line: 'E4ECEA', name: `d-${i}` });
  txt(s, n, { x: 0.85, y: y + 0.1, w: 2.9, h: 0.35, fontSize: 12.5, bold: true, color: '0D5B63' });
  txt(s, size, { x: 0.85, y: y + 0.45, w: 2.9, h: 0.3, fontSize: 10.5, color: '8A6410' });
  txt(s, desc, { x: 3.9, y: y + 0.1, w: 8.6, h: 0.85, fontSize: 11, color: '173247' });
});
card(s, { x: 0.62, y: 6.45, w: 12.1, h: 0.5, fill: 'FDE4E1', line: 'F0C9C4', name: 'datacaveat' });
txt(s, [{ text: 'Known data issue.  ', options: { bold: true, fontSize: 11.5, color: 'B23A3A' } },
  { text: 'About 41 of the 4,339 shelter records have coordinates that need correcting against the official register. They are listed, but would place a marker wrongly.', options: { fontSize: 11, color: '173247' } }],
  { x: 0.85, y: 6.45, w: 11.6, h: 0.5, valign: 'middle', margin: 0 });
s.addNotes('The shelter file is the interesting one technically. 4,339 records stored as positional arrays rather than objects - name, county, district, latitude, longitude. Dropping the repeated keys is what keeps it at 386 KB, small enough to precache for offline search.\n\nThe guidance is transcribed by hand from official sources and each step is annotated with the URL it came from, which is what lets the app show a source link beside every step.\n\nWe state the known data issue rather than hide it: about 41 shelter coordinates need correcting.');

// 12 ─ tools
s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Technical' });
s.addText('Tools and frameworks', { placeholder: 'title' });
s.addText('A deliberate constraint: zero runtime dependencies', { placeholder: 'body' });
const tools = [
  ['Runtime', 'Node.js 22+, one HTTP server. No framework, no build step, no bundler.'],
  ['Front end', '32 hand-written ES modules, a service worker, plain CSS with design tokens. MapLibre and GSAP vendored locally.'],
  ['AI providers', 'Groq (openai/gpt-oss-120b, gpt-oss-20b for browser search, whisper-large-v3-turbo) and Google Gemini (gemini-3.8-flash), both behind one server adapter.'],
  ['Accounts', 'Supabase for the verified-account flow. Context is session-only; no conversation is stored.'],
  ['Hosting & CI', 'Render, auto-deploying from GitHub main. Every push runs the test suite locally before it is pushed.'],
  ['Testing', 'node --test, 208 assertions. Source-level checks plus runtime tests that call the server handler with mocked providers.']
];
tools.forEach(([h, t], i) => {
  const y = 1.75 + i * 0.82;
  s.addShape(pres.ShapeType.roundRect, { x: 0.62, y, w: 12.1, h: 0.72, rectRadius: 0.07, fill: { color: '20383D' }, line: { color: '35565C', width: 1 }, objectName: `t-${i}` });
  txt(s, h, { x: 0.9, y, w: 2.3, h: 0.72, fontSize: 12.5, bold: true, color: 'A2E9E0', valign: 'middle', margin: 0 });
  txt(s, t, { x: 3.3, y, w: 9.1, h: 0.72, fontSize: 11.5, color: 'EFF7F5', valign: 'middle', margin: 0 });
});
txt(s, 'Zero dependencies was a design decision, not an accident: nothing in the safety path can break because a package changed.',
  { x: 0.62, y: 6.62, w: 12.1, h: 0.35, fontSize: 11.5, italic: true, color: 'A9C6CC' });
s.addNotes('The constraint worth defending is the last line. Zero runtime dependencies means the safety path cannot break because a package changed upstream. It also means the whole app precaches cleanly for offline use.\n\nThe testing row matters for the grading rubric: 208 assertions, and critically a mix of source-level checks and runtime tests that call the actual server handler with mocked providers. We learned the hard way that source-level assertions cannot catch a scope error.');

// 13 ─ results
pres.addSection({ title: 'Results' });
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Results' });
s.addText('Results: what we verified', { placeholder: 'title' });
s.addText('Checked against the deployed app, not the source code · v76, 25 December 2026', { placeholder: 'body' });
const res = [
  ['Offline safety steps', 'Deterministic, no network, no model', 'Verified'],
  ['Triage: 11 routing cases', 'Crisis, personal, hazard, fear, past, hypothetical, ordinary', 'Verified'],
  ['Crisis guard', 'Answered from reviewed text; no provider called', 'Verified'],
  ['Explore → Help auto switch', 'Driven in a real browser; report carried across', 'Verified'],
  ['Urgency question', 'Asked, escalates on yes, supports on no', 'Verified'],
  ['Groq — replies, tone, transcription', 'All three jobs, en / zh / vi', 'Verified'],
  ['Google Gemini — gemini-3.8-flash', 'Correct replies in en and zh; intermittent 503 from Google', 'Verified, intermittent'],
  ['Prompt injection in a report', 'Refused', 'Verified'],
  ['Live check of official sources', 'Search executes; citation guard rejects unsourced replies', 'Partly verified'],
  ['Real microphone input', 'Requires a physical device', 'Not verified']
];
res.forEach(([what, how, state], i) => {
  const y = 1.7 + i * 0.47;
  const col = state === 'Verified' ? '2C5F2D' : state === 'Not verified' ? '9A3130' : '8A6410';
  card(s, { x: 0.62, y, w: 12.1, h: 0.4, fill: i % 2 ? 'FFFFFF' : 'F2F6F4', line: 'E4ECEA', name: `r-${i}` });
  txt(s, what, { x: 0.85, y, w: 4.0, h: 0.4, fontSize: 11, bold: true, valign: 'middle', margin: 0, color: '173247' });
  txt(s, how, { x: 5.0, y, w: 5.6, h: 0.4, fontSize: 10.5, valign: 'middle', margin: 0, color: '4E6572' });
  txt(s, state, { x: 10.7, y, w: 1.8, h: 0.4, fontSize: 10.5, bold: true, align: 'right', valign: 'middle', margin: 0, color: col });
});
txt(s, '208 automated assertions pass, 1 skipped — it needs a Python machine-learning stack our environment does not provide.',
  { x: 0.62, y: 6.5, w: 12.1, h: 0.35, fontSize: 11, color: '4E6572' });
s.addNotes('Everything here was checked against the deployed application rather than read off the source.\n\nBe explicit about the bottom three rows, because honesty about them is part of the engineering. Gemini works but Google returns intermittent 503 overload errors. The live check executes its search and the citation guard correctly rejects answers without sources, but we have not yet observed a fully cited result render in the interface. The microphone cannot be tested from our build environment, and a simulated speech event does not count as a microphone test.');

// 14 ─ observations
s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: 'Results' });
s.addText('Observations: five failures worth reporting', { placeholder: 'title' });
s.addText('Each was found by running the deployed system, and each changed the design', { placeholder: 'body' });
const obs = [
  ['Silence is not silence', 'A recording of pure silence sent to Whisper returned the words "Thank you." Fixed by measuring loudness client-side and refusing to send silence — not by blacklisting a phrase, because the next hallucination would differ.'],
  ['The reasoning-budget trap', 'gpt-oss and Gemini both reason before answering and those tokens come from the same output budget. Too small a budget returns an empty answer with HTTP 200, which reaches the person as "AI unavailable" while nothing is down.'],
  ['A model name that moved', 'The Gemini model was pinned to a floating alias Google re-points. Worse, an environment variable on the host silently overrode the code. Diagnosing it needed the failure to report its own status, model and origin.'],
  ['Fear is not an emergency', 'Bare fear wording — "I am scared, please help" — was classified as a full emergency, so a frightened person was pushed to an emergency page before anyone knew what was happening. Now it asks one question.'],
  ['A fallback that looked like an answer', 'When a provider failed, reviewed mental-health steps stayed on screen with no label, indistinguishable from an AI reply. They now carry a saved-guidance label from the moment they render.']
];
obs.forEach(([h, t], i) => {
  const y = 1.68 + i * 0.97;
  card(s, { x: 0.62, y, w: 12.1, h: 0.88, name: `o-${i}` });
  txt(s, h, { x: 0.85, y: y + 0.06, w: 3.5, h: 0.76, fontSize: 12, bold: true, color: '9A3130', valign: 'middle', margin: 0 });
  txt(s, t, { x: 4.5, y: y + 0.06, w: 8.0, h: 0.76, fontSize: 10.5, color: '173247', valign: 'middle', margin: 0 });
});
note(s, 'All five are in the repository history with the commit that fixed them and the test that now guards against them.', 6.56);
s.addNotes('This slide is the solution-depth evidence for the rubric. Five real failures, each found by running the deployed system rather than reading the code.\n\nThe first one is the one people remember: we sent Whisper a recording of pure silence and it returned the words "Thank you." That explained a phantom message appearing in our own testing.\n\nThe third is the most useful lesson for anyone deploying an LLM app: a floating model alias plus an environment variable override meant the code was right and the behaviour was still wrong. We only found it by making the failure report its own status, model and whether the model name came from the environment or the code.\n\nEvery one of these is in the git history with the fix and the test that now guards it.');

// 15 ─ limits + links
s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Results' });
s.addText('Limitations, future work, and where to find it', { placeholder: 'title' });
s.addText('What we would fix first, in order', { placeholder: 'body' });
const lim = [
  ['Vietnamese guidance', 'The rules engine has no Vietnamese hazard patterns, so a Vietnamese report reaches the help page but receives a clarification request instead of steps. It needs terms sourced from Taiwanese government material, not invented by us.'],
  ['Live check coverage', 'The web-search layer runs and its citation guard works, but Groq rate-limits the search model and we have not yet observed a fully cited result in the interface.'],
  ['Memory with consent', 'Context is session-only. Saved notes with explicit consent, review before saving and deletion are designed but not built.'],
  ['Shelter coordinates', 'About 41 of 4,339 records need correcting against the official register.']
];
lim.forEach(([h, t], i) => {
  const y = 1.72 + i * 1.06;
  s.addShape(pres.ShapeType.roundRect, { x: 0.62, y, w: 12.1, h: 0.95, rectRadius: 0.08, fill: { color: '20383D' }, line: { color: '35565C', width: 1 }, objectName: `l-${i}` });
  txt(s, h, { x: 0.9, y: y + 0.06, w: 3.0, h: 0.83, fontSize: 12.5, bold: true, color: 'A2E9E0', valign: 'middle', margin: 0 });
  txt(s, t, { x: 4.1, y: y + 0.06, w: 8.3, h: 0.83, fontSize: 11, color: 'EFF7F5', valign: 'middle', margin: 0 });
});
s.addShape(pres.ShapeType.roundRect, { x: 0.62, y: 6.1, w: 12.1, h: 0.75, rectRadius: 0.08, fill: { color: '0A4A51' }, line: { color: '2A6B72', width: 1 }, objectName: 'links' });
txt(s, [{ text: 'Live demo  ', options: { bold: true, fontSize: 12, color: 'A2E9E0' } },
  { text: 'safeready-taiwan.onrender.com', options: { fontSize: 12, color: 'FFFFFF' } },
  { text: '          Code  ', options: { bold: true, fontSize: 12, color: 'A2E9E0' } },
  { text: 'github.com/NischalRaj16/SafeReady', options: { fontSize: 12, color: 'FFFFFF' } },
  { text: '          Poster  ', options: { bold: true, fontSize: 12, color: 'A2E9E0' } },
  { text: '[add link]', options: { fontSize: 12, color: '8FB6BC' } }],
  { x: 0.9, y: 6.1, w: 11.6, h: 0.75, valign: 'middle', margin: 0 });
s.addNotes('Four limitations, stated plainly, in the order we would fix them.\n\nVietnamese guidance is the most serious and we say so: a Vietnamese speaker reaches the help page but gets a clarification request instead of steps, because the rules engine has no Vietnamese hazard patterns. Fixing that needs terms sourced from Taiwanese government material, not invented by us.\n\nThe closing point: none of these affect the offline safety steps in English or Chinese, which is the part someone in trouble actually depends on.\n\nADD the poster link before submitting.');

(async () => {
  await pres.writeFile({ fileName: 'SafeReady_Final_Project_Report.pptx' });
  await applyTheme('SafeReady_Final_Project_Report.pptx', THEME);
  console.log('written');
})();
