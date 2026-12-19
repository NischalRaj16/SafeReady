# SafeReady Taiwan — demo script

**App:** https://safeready-taiwan.onrender.com · **v62** · commit `33f46ff9`

**Before you start.** Open the site five minutes early and leave the tab open. Render's
free tier sleeps, and a cold start takes about a minute. Set the alert area to **New
Taipei City** and the Explore city to **Taipei** so nothing has to be chosen on stage.
Use a **Chromium browser** — live dictation needs the browser's own speech engine.

**Say this once, early:** the safety steps come from Taiwan government guidance saved on
the device, and Captain Cat's reply is written from those same steps. The steps never
wait for the AI.

---

## 1 · Explore — a day plan

Go to **I feel good**. Type or speak:

> I want to go hiking and eat seafood

Show the plan: hiking first, seafood second. Open **Open in Maps** on one stop.

Say: *the plan is built from Tourism Administration open data saved on 10 December. It
shows what is listed, not what is open today.*

**Do not** say a trail is open or safe. The app does not know that.

**If it stalls:** the plan appears before any AI is contacted, so you will still have it.
Fall back to reading the plan that is on screen.

---

## 2 · The handoff — Explore to I need help

Still in the Captain Cat chat, type:

> I'm so scared, it's really dark and someone is following me.

The app moves itself to **I need help**, carries the exact message across, and answers
there. Point out three things:

1. The person never retyped it.
2. Captain Cat says **110**, the police number — not 119. The page agrees: *Police
   assistance · 110*.
3. *What SafeReady understood* shows **Immediate safety** and **Emotional support**.

**Verified live on 19 December.** This is the strongest moment in the demo — the AI and
the saved guidance give the same emergency number because both come from the same rules.

---

## 3 · I need help — typhoon, then Ask CC

Reload **I need help**. Type:

> I am under the Typhoon.

Captain Cat replies above *Your guidance*, ending **"Look at Your guidance for more
detail."** Tap that line; it scrolls to the steps. Point at the attribution line: it names
**Groq** and says the description is sent there.

Then scroll to **Ask Captain Cat** and ask:

> What are CWA warnings?

Link out to the Central Weather Administration source when it comes back.

**If the AI is slow or down:** after 15 seconds the card shows the saved guidance labelled
*Saved guidance*. Say so plainly — that is the designed behaviour, not a failure. The
steps are already on screen either way.

---

## 4 · Shelters

Open the **shelter directory**. Use the demo area rather than live location. Open one
shelter in Maps.

Say: *this is the saved national list — 4,339 sites. It shows where shelters are, not
whether one is open right now. That needs confirming on the day.*

---

## 5 · Talk with a local

Show a bundled phrase in Traditional Chinese with pinyin. Tap a local reply and show it
in the visitor's language. These are bundled and work offline.

Only demonstrate **custom translation** if it answers on the first try. Skip it otherwise.

---

## 6 · Family message

Open **Connect → Check in with family**. Use a fictional number: **+886 900 000 000**.

Edit the draft, press **Review message**, and read out what the review shows: the exact
recipient and the exact text. Then press **Send your message** and show the SMS composer
opening — *"Opens your messaging app. Tap Send there to complete."*

**Do not press send in the messaging app** unless you are using a consenting test
recipient. **Never dial 119 or 110 during the demo.**

**On a laptop with no SMS handler:** use **Copy message** instead. That is the designed
desktop path.

Worth saying: the app never claims a message was delivered, because a web page cannot
know that.

---

## 7 · Offline, to finish

Turn off Wi-Fi and reload. The saved guidance still answers. Server-backed features are
marked unavailable rather than failing silently.

---

## Fallbacks at a glance

| If this fails | Do this |
|---|---|
| Microphone / dictation | Type it. Every step works typed. |
| Groq | Wait 15 s for the *Saved guidance* card, and say why it says that. |
| Geolocation | Use the pre-set demo area. |
| SMS composer | **Copy message**. |
| Render asleep | Keep the tab open from five minutes before. |

## Do not say

- That a trail, road or shelter is **open**, **safe** or **passable** — the app shows
  saved listings, not live status.
- That a message was **sent** or **delivered**.
- That the emotion reading comes from the research model. It does not in this
  deployment; keyword rules answer, and the reply says so.
