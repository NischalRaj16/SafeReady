# SafeReady Taiwan

**An offline-first emergency and emotional-support companion for students, visitors and residents in Taiwan.**

[**Open the live app**](https://safeready-taiwan.onrender.com/) · [Final report (PPTX)](SafeReady_Final_Project_Report.pptx) · [Data sources](SOURCES.md)

![SafeReady home screen with Captain Cat, the in-app guide](docs/img/home.png)

## What it does

- **Safety steps first.** Rules on the device recognise the hazard and show sourced steps, even with no network.
- **AI only explains and supports.** A language model never decides whether something is an emergency. Crisis messages get reviewed text and 119 / 110 / 1925.
- **4,339 earthquake shelters** searchable offline, plus a Taiwan map with areas you can save.
- **Captain Cat**, a calm in-app guide you can type or talk to, using Groq or Gemini when online.
- **Family message** that you review and send yourself.
- Interface in **English, 繁體中文 and Tiếng Việt**. Rule-based hazard detection covers English and Chinese.

## How it works

```mermaid
flowchart LR
  A[Your message] --> B[On-device triage<br/>rules, not a model]
  B --> C[Sourced safety steps<br/>work offline]
  C --> D[AI explanation and support<br/>Groq or Gemini]
  C --> E[Shelters and family message]
  B -->|crisis wording| F[Reviewed reply<br/>119 / 110 / 1925]
```

**Stack:** Node.js 22+ with no runtime npm packages, JavaScript modules, service worker, Groq, Gemini, Whisper, Supabase Auth, Render.

## Quick start

```sh
git clone https://github.com/NischalRaj16/SafeReady
cd SafeReady
node server.mjs      # then open http://127.0.0.1:4173
node --test          # run the tests
```

## Team

Term project by Team 10, Generative Artificial Intelligence, Fall 2026, Chang Gung University.
Nischal Sadashivaiah (Raj) was responsible for the architecture, AI provider integration, triage engine, test suite and deployment.
The [component table](#code-and-team-integration) lists the parts by team member.

---

# Detailed documentation

## Open the current v29 preview

On Windows, open `SafeReady.exe` from this folder. The launcher checks the app build before reusing an existing server and opens a fresh `?preview=v29` URL, so an old v26/v27 server or service-worker cache cannot be mistaken for the current build. Confirm the footer says **v29** and the Captain Cat greeting is visible. `node server.mjs` also serves the app locally, then open `http://127.0.0.1:4173/?preview=v29` in Edge or Chrome.

The real-time weather, CWA/CNA/USGS updates, and OpenFreeMap tiles require internet and DNS access on the computer running the local server. When these cannot connect, the app keeps retry and official-source links; it never presents a saved reading as live. The current public Supabase client settings are in `.account-config.json` on this computer, which is excluded from team ZIP files.

For optional online AI, generate a **new** Groq key and, if using memory, a Mem0 key. Run `powershell -ExecutionPolicy Bypass -File .\Start-SafeReady-With-AI.ps1` in this folder. The script prompts privately, passes keys only to that local server process, and opens a fresh app window. Then sign in with a verified email under Account and select Groq in Captain Cat chat. Memory is used only when the user opts in. The key pasted into an earlier chat should be rotated and not reused. Without these server keys, offline safety guidance and Captain Cat's local interface still work, but live Groq and Mem0 calls do not.

A multilingual, offline-capable Taiwan travel and emergency companion for international students, first-time visitors, solo travellers, residents and hikers. Captain Cat welcomes users with **I feel good** for current weather and exploration, or **I need help** for Raj’s disaster guidance and Lena’s emotional support. A floating **Chat with Captain Cat** button opens a compact help panel on every screen: type or tap the microphone, see offline safety steps, and optionally ask local Ollama or account-gated Groq a follow-up question or hear its reply. Version 28 defaults to a measured light theme, provides a dark switch, places the help input and primary action ahead of situation chips, and improves offline and error routes. Captain Cat's hello GIF remains, while reduced-motion settings show a still illustration. The first milestone follows Linh through an earthquake, distress and a failed attempt to reach her brother. The emergency prototype uses local rules and reviewed message templates without a paid service; optional Groq and Mem0 require server-side configuration. [Editable Figma design](https://www.figma.com/design/8seBcilOYWO8ou4MPYr061), [design handoff](FIGMA_DESIGN.md), and [v28 interface specification](DESIGN_SYSTEM_V28.md) document the interface.

## Run locally

On this Windows computer, double-click **SafeReady.exe** in this folder. It starts the local service and opens SafeReady in its own app window. If port 4173 is occupied, the launcher chooses a free local port automatically. The launcher uses the Node.js installation and Microsoft Edge or Google Chrome. Keep the executable with the other project files. To add the app to the Windows Start menu, use **Install app** when that button appears in the browser.

## Email accounts and verification

Account sign-in is optional. The emergency guide remains available without an account or an internet connection. SafeReady uses Supabase Auth for email/password accounts, verification and password recovery. The same verified email and password can sign in on another SafeReady installation connected to the same project. Personal incident descriptions, messages, location and settings are not synced.

To enable accounts, create a project at [Supabase](https://supabase.com/dashboard). In its Authentication settings, enable email sign-in and **Confirm email**. SafeReady accepts the confirmation or recovery link from the default email, or a numeric code from a customized template using `{{ .Token }}`. Configure email delivery appropriate for the intended users. The default Supabase mail service is for limited testing and has recipient and rate restrictions. Copy the project URL and its **publishable** or legacy **anon** key from the project's API settings.

Open **Account** in SafeReady and enter those two public settings in **Connect account service**. Never enter a secret or service-role key. SafeReady stores the public configuration in `.account-config.json` beside the app, outside the web-served directory. Alternatively, set `SAFEREADY_AUTH_URL` and `SAFEREADY_AUTH_PUBLISHABLE_KEY` as environment variables before launching the local server. Environment variables take precedence.

New users create an account, then copy the confirmation link from their email and paste it into the app's verification field. Users can resend confirmation mail or request a recovery email and paste its reset link to set a new password. The link is single use. A signed-in session stays in server memory for at most 30 minutes and ends if the server restarts. The app stores the session identifier in an HttpOnly, SameSite cookie and does not store a password. The app refuses a provider response that would sign in an account whose email is not confirmed. To change a project later, close SafeReady and remove the local public-settings file before connecting the new project.

The local prototype listens only on this Windows computer. Cross-device use requires each installation to be configured for the same Supabase project. A hosted, shared version requires HTTPS, a production email service and a separate security review.

Use Node.js 22 or later. Open a terminal in the folder containing this README.

```sh
node server.mjs
```

Open [SafeReady on this computer](http://127.0.0.1:4173). Stop the server with Ctrl+C. You can set the `PORT` environment variable to use another port. There are no packages to install or build. Keep the Node server running to fetch current reports. The server listens only on the loopback address.

```sh
node --test
```

## Try the team milestone

1. Open SafeReady and choose **I need help** with Captain Cat. Select a situation in the field guide. Each of the twelve buttons immediately shows the corresponding guidance. Select the language control twice from English to choose Vietnamese. Text input and dictation are also available. **I feel good** opens current weather and exploration links; attractions and itinerary planning remain for the next team milestone. The Home weather summary shows Taipei model conditions when connected; choose **Other areas** to view another Taiwan location or request GPS.
2. Check the recognized hazards and needs. Edit the description to correct them. Ongoing earthquake shaking puts the immediate protective action ahead of grounding.
3. Check off safety steps, inspect their sources, or choose a short grounding exercise after you confirm that you are out of immediate danger. An optional 30-minute check-in works while the tab stays open.
4. Select **Prepare a family message**. Enter a recipient and edit the text. Location requires a separate request and a separate choice to include it. Review the exact recipient and text before opening the messaging app. The person sends the message from that app.
5. Switch to **繁中** for Traditional Chinese. Speech recognition, speech synthesis, GPS, SMS, phone and file-sharing behavior depend on the browser, device, installed handlers and permissions.

## Data and offline behavior

The Updates screen now shows Open-Meteo current model conditions for selected Taiwan locations or an optional GPS point, alongside the separately sourced CWA, CNA and USGS reports. Map users can opt into live GPS tracking while the map is open; it stops when they leave the screen. The map displays nearby mapped road/trail names where available and links to the official Forestry Agency closure list and Highway Bureau road conditions. These mapped features are not verified passable routes. The optional local profile stores age, gender and visitor role only in that browser and can be cleared; it is not sent with weather, news, map or emotion requests.

- **Classifications** describe the words entered by the user. They cannot confirm an actual disaster, injury status or personal safety. Situation examples are local illustrative inputs. Guidance is a dated, bundled set of conditional steps with source links.
- **Situation updates** come from the local server’s fixed public sources. Inspect the status, publisher and dates in the updates screen. A missing or empty response cannot establish an all-clear. See [data sources and coverage](SOURCES.md).
- **Offline use** begins after a successful first visit displays **Offline guide ready**. The service worker preloads the guide, both languages and the shelter snapshot. Disconnect and reload the same local address to try it. Opening the HTML as a file skips this setup. A fresh device needs an online or local-server visit first.
- **Shelters** use 4,339 named earthquake-designated entries with usable coordinates in the saved National Fire Agency directory, refreshed on 8 December 2026. Search by city in English or place name in Chinese. Optional GPS sorts the results on the device by straight-line distance. Confirm opening, access, capacity and suitability with local authorities. Source coordinates and addresses can contain errors. The separate opening-status feed is linked from the directory. [Dataset and Open Government Data License v1.0](https://data.gov.tw/dataset/73242)
- **Personal information** stays in page memory for the core text flow. Browser storage holds the language preference, offline resources and public report snapshots. Choosing dictation may send audio to a browser speech provider. A system voice can use an online service. The user controls GPS, SMS, dialer and file-sharing handoffs. Local media previews use object URLs that are revoked when cleared or when leaving Connect.
- **Device testing** requires HTTPS on a real phone for service workers and sensitive browser features. The loopback address always refers to the device opening it. A phone needs a separately hosted HTTPS instance of the app and feed handler.

## Code and team integration

| Component | Entry point |
| --- | --- |
| Raj’s multi-label classifier, English and Chinese guidance | [engine.mjs](dist/engine.mjs) |
| Lena’s local English emotion model and result display | [emotion_worker.py](emotion_worker.py), [emotion.mjs](emotion.mjs), [app.mjs](dist/app.mjs) |
| Scenario tests, safety ordering and prompt handoffs | [engine.test.mjs](tests/engine.test.mjs) |
| Parsa’s retrieval contract and Lena’s support/message contract | [Integration guide](integration/README.md), [JSON schema](integration/handoff.schema.json), [four prompt templates](integration/handoff.mjs) |
| User interface, personal tools and permission boundaries | [app.mjs](dist/app.mjs), [connect.mjs](dist/connect.mjs) |
| Public report retrieval and display | [feed.mjs](feed.mjs), [updates.mjs](dist/updates.mjs) |
| Online Taiwan map and optional offline areas | [maps.mjs](dist/maps.mjs), [map-pack.mjs](dist/map-pack.mjs), [map-tiles.mjs](map-tiles.mjs) |
| Shelter lookup and offline shell | [shelters.mjs](dist/shelters.mjs), [sw.js](dist/sw.js) |

## Proposal review and production prerequisites

Reviewed all nine slides, including speaker notes and the screen sketches, from `team10_M1561031.pptx`. Slides 1–2 establish Understand, Calm, Guide, Connect and team responsibilities. Slides 3–4 define Linh and the earthquake-family milestone. Slides 5–7 specify editable input, short sourced guidance and review-before-send. Slides 8–9 extend the flow through family contact and follow-up.

The prototype keeps urgent protective steps ahead of emotional exercises. It leaves unknowns explicit and requires a user action for contact. It uses a directory snapshot for offline shelter lookup and preserves the publisher’s original text for reports. English and Traditional Chinese cover the interface and rule-based guidance. Additional languages are available through machine translation. Verified alert translations, production retrieval, closed-app push and authority dispatch still require separate integration and validation.

## Lena's emotion classifier

### Optional Groq and Mem0 in the web app (v27)

After **Get safety steps**, the Captain Cat popup and full field guide offer **Groq online** as an additional AI service. The existing local Ollama and CGU options remain. Groq chat requires a verified Supabase sign-in; the safety guide and local steps remain open without an account. The popup streams the AI reply and shows crisis call options before any AI text when the server's crisis pre-check matches. This is not a clinically validated crisis detector.

The popup's **Use my saved memory** control is off by default. When enabled, Mem0 may return only bounded, account-scoped mood, coping and goal facts. Users can review and save a predefined coping strategy or goal in the popup. Raw report and question text is not saved as a Mem0 memory through that review action. Groq receives the report and question when the user selects its online service. See [Groq, Mem0 and MCP setup](GROQ_MEM0_MCP.md). A Groq key pasted into chat must be rotated; set the new key only in the server environment. The optional Mem0 key also belongs only on the server. Live service use requires configured Supabase, Groq and optionally Mem0 credentials.

The field guide now runs Lena's **`emotion_roberta_base_v2`** locally for English free-text descriptions. It suggests one of Calm, Anger, Sadness, Anxiety or Panic and offers a short response. Raj's independent hazard/need classifier and safety instructions appear immediately; loading or failure of the emotion model cannot change their urgency or block the guide. Samples are explicitly illustrative and are not treated as a user's own emotional report. Traditional Chinese and Vietnamese text is not sent to this English-only model. The text stays on this computer's loopback service, and the model loads from saved files without downloading weights at runtime.

The supplied `All_models.zip` includes the model's `safetensors` weights, tokenizer, configuration and generated disaster test data. The selected weights are stored under `models/emotion_roberta_base_v2/`, outside `dist/`, so the web server cannot serve them. Python 3.12, PyTorch, Transformers 4.46.3, tokenizers 0.20.x and safetensors are needed to run the model. The project uses `.python-packages` on its local Python path when present. On a new computer, install PyTorch for that device, then run `python -m pip install --target .python-packages -r emotion-requirements.txt` in this folder. If `python` selects another version, set the server environment variable `SAFEREADY_PYTHON` to the full path of the compatible Python executable. The first emotion check may take up to a minute on a CPU while the model loads; later checks reuse the process. The emergency guide is available throughout.

I repeated the evaluation on the archive's 300 held-out, generated disaster messages: **macro-F1 0.90895** (Anger 0.929, Anxiety 0.862, Calm 0.938, Panic 0.960, Sadness 0.857). This matches Lena's reported ~0.91. Her own README calls that an optimistic in-domain estimate; it has not been validated on real users or in other languages. `python evaluate_emotion.py PATH_TO_All_models.zip` repeats the check locally. The model's tone is a suggestion, not a diagnosis or an indication that someone is physically safe.

The requested National Fire Agency earthquake collection organizes guidance around protection during shaking, subsequent safety checks, evacuation and checking on relatives. Those topics informed the transition from immediate steps to a reviewed family message. [Taiwan Fire Disaster Prevention earthquake collection](https://www.tfdp.com.tw/en/index.php?code=list&ids=166)

Before operational use, obtain review from Taiwanese emergency responders and native-language reviewers, validate the feed and shelter refresh policies, and test permission denial, poor connectivity and external handoffs on target iOS and Android devices. Refresh the shelter snapshot periodically and bump the service-worker cache version when changing bundled files.

## Traveler tools, maps and GenAI

Version 23 includes the linked 3D Captain Cat artwork on the home and brief launch screen. The app retains the original linked image in `dist/assets/captain-cat-linked.webp`; the transparent cutout and six expression portraits are in `dist/assets`. `build_cat_assets.py` rebuilds the six portraits and looping GIF from the included sprite sheet. In the English chatbot, Lena's suggested Calm, Anger, Sadness, Anxiety, or Panic changes Captain Cat's expression; a model suggestion is not a reliable reading of a person's feelings. The animated GIF appears while an emotion result is pending.

The weather card shows Open-Meteo current model conditions with Taiwan time, condition, wind and precipitation. It first asks the local service, then tries the public provider directly if the local request fails; both paths need internet. Official CWA warnings remain linked separately. **Use my location** asks the device for a position. On computers without a usable location fix, the app explains permission denial, timeout or device failure and keeps the manual Taiwan area selector available. A failed GPS request does not erase the last weather report. The map uses the same clearer location messages. Browser and operating-system location permissions must be enabled for a real GPS fix.

Choose a traveler profile on the field guide to find a relevant contact or resource. The illustrated guides cover 11 situations. **Taiwan map** opens an interactive street and path map with markers for the bundled earthquake shelter directory. It works for visitors, students and hikers without an account. Use the location button only when you want to center it on your position. Move the map to a destination, select a 5, 10 or 20 km radius, and select **Save this area offline** before losing reception. **Save Taiwan overview** stores a lower-detail nationwide view. The download reports progress and saved tile count; the same areas remain visible after an offline reload on that device. The download requires the local SafeReady server to be running and an internet connection, and browser storage can evict saved map data.

Online map detail comes from OpenFreeMap's OpenStreetMap-based vector tiles through the local server. The app stores tiles only after the user requests a bounded area, with at most four concurrent downloads and a limit of 3,000 tiles or 50 MB per request. Detail is available through zoom 14; closer views enlarge existing detail. The map shows mapped paths, not their current condition or a safe route. The shelter dataset is an earthquake-site snapshot, not a live occupancy or opening-status feed. Check official alerts, local trail closures and on-site signs. The shelter directory's separate downloadable SVG remains available as a simple portable reference with a numbered key and addresses; it has no street or trail detail.

Turn on bulletin watching to receive qualifying new reports while the app is open. Coverage, filtering and timing are documented in SOURCES.md. For notifications while SafeReady is closed, the Updates page links to the National Fire Agency official disaster app; this local prototype has no closed-app push service. The MOFA office directory was checked against the current official file on 8 December 2026; its 67 offices had no material phone or address changes. Consult the originating authority for later changes.

The Translator accepts a source text and a target language name. Emotional support sends only a selected feeling and language after the user confirms immediate safety. After typed disaster guidance, **Ask Captain Cat** offers an optional AI explanation of the reviewed steps, with voice input and read-aloud when supported by the browser. Lena’s English emotion suggestion can adjust the answer’s tone, but cannot determine physical safety. These features use local Ollama by default. Install Ollama and a multilingual chat model, for example with `ollama pull gemma3:1b`. On Windows, SafeReady starts installed Ollama on a free local port when needed. The default model is `gemma3:1b` when installed, then the smallest eligible model. Set `SAFEREADY_OLLAMA_MODEL` to pin a model. To enable the optional CGU Cloud selection, set `CGU_API_KEY` on the server and optionally `CGU_MODEL`. Generation requires the loopback server. Model quality varies by language; the local classifier and safety steps remain available during model loading or outages.

The screen-language picker uses the browser's on-device Translator API when the requested pair is available. English and Traditional Chinese remain the built-in interface languages. A browser may require an initial language-pack download. Published alert originals remain available. Emotional check-ins provide general support and cannot assess physical safety or diagnose a condition.

## Hualien proposal scenario

The core navigation and twelve quick-situation responses include an offline Vietnamese option. Tap **Bão**, **Động đất**, then **Có người chảy máu** to follow the proposed storm, earthquake and injury sequence. The emergency phrase card gives traditional Chinese, pinyin and Vietnamese. In Connect, a Vietnamese family draft can be edited before reviewing the recipient and opening the device's messaging app. The optional 30-minute in-tab check-in includes a link to the Ministry of Health and Welfare's 24-hour 1925 service.

The Vietnamese quick responses are authored fixed guidance with source links. Free-form emergency classification currently recognizes English and Traditional Chinese, and other screens retain some English when Vietnamese is selected. Speech availability varies by browser. The translations and first-aid content need review by qualified bilingual responders. Alert headlines and safety steps can be sent to the translation tool by explicit user choice. Translations are machine-generated and their originals remain available from the source. The current system retrieves rule-matched, source-linked guidance and offers separate AI translation; a validated model-generated RAG answer and verified automatic full-alert translations remain future integration work. Shelter bearings are straight-line estimates and do not establish whether a route or shelter is safe.


