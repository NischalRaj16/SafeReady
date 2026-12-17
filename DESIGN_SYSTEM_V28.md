# SafeReady Taiwan · v28 interface system

Implemented in `dist/style.css` and `dist/app.mjs`. Light is the initial theme on every device. The header control switches to Dark and stores that choice locally. The system uses Atkinson Hyperlegible Next when installed, then Segoe UI, Microsoft JhengHei and system UI. The palette was checked with UX Prototype's contrast tool on 11 December 2026. Ratios below are foreground against the **named actual surface**, not abstract token comparisons.

## Color tokens and measured contrast

| Theme | Pair and surface | Colors | Ratio | Use |
|---|---|---|---:|---|
| Light | ink / page | `#172e35` / `#f6f8f7` | 13.32 | Body and headings |
| Light | secondary / panel | `#405860` / `#ffffff` | 7.55 | Supporting copy |
| Light | muted / panel | `#53686f` / `#ffffff` | 5.87 | Metadata |
| Light | primary / panel | `#0d5b63` / `#ffffff` | 7.80 | Links and icons |
| Light | primary / tint | `#0d5b63` / `#e5f2f0` | 6.79 | Active tab and badges |
| Light | on-primary / solid | `#ffffff` / `#0d5b63` | 7.80 | Main action |
| Light | emergency / panel | `#9a3130` / `#ffffff` | 7.35 | Dial links |
| Light | on-emergency / dial fill | `#ffffff` / `#9a3130` | 7.35 | Dial button |
| Light | border / panel | `#81999d` / `#ffffff` | 3.01 | Interactive outlines |
| Dark | ink / page | `#eff7f5` / `#101e23` | 15.66 | Body and headings |
| Dark | secondary / panel | `#cadbd8` / `#182b31` | 10.24 | Supporting copy |
| Dark | muted / panel | `#afc8c3` / `#182b31` | 8.31 | Metadata |
| Dark | primary / panel | `#8bd6d0` / `#182b31` | 8.84 | Links and icons |
| Dark | primary / tint | `#8bd6d0` / `#25484d` | 5.98 | Active tab and badges |
| Dark | on-primary / solid | `#ffffff` / `#145b63` | 7.76 | Main action |
| Dark | emergency / panel | `#e28a86` / `#182b31` | 5.75 | Dial links |
| Dark | on-emergency / dial fill | `#2a1010` / `#e28a86` | 6.96 | Dial button |
| Dark | border / panel | `#72939a` / `#182b31` | 4.45 | Interactive outlines |

`--primary` is for text, links and icons. `--primary-solid` is a separate fill, especially in dark mode. Red is reserved for actual dial actions and their numbers. A network error uses normal supporting text. Borders use the 3:1 UI threshold; ordinary text uses at least 4.5:1. The checked token layer is the first `:root` block in `dist/style.css`; the dark attribute block changes token values for that mode.

## Type, spacing, motion

The base is 16 px with 1.58 body line height. The fluid ramp is 0.78, 0.875, 1, 1.0625, 1.1875, `clamp(1.3rem,2vw,1.5rem)`, `clamp(1.65rem,2.5vw,2.1rem)` and `clamp(2rem,4vw,2.9rem)`. Headings use weight 760 and 1.12 line height. Phone numbers, time labels and eyebrows use Consolas/Cascadia Mono fallback. Space is based on 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 56, 72. Radii are 8, 12, 16, 22 px and pill. Motion takes 140 or 220 ms, moves no more than 2 px and is removed with `prefers-reduced-motion`. Dark elevation uses borders, with no shadows.

## Components and states

| Component | Default / hover | Focus / busy / error / offline |
|---|---|---|
| Main button | Solid teal with white label; hover darkens | 3 px teal or pale teal focus outline. Busy controls stay present with `aria-busy`; action handler guards repeats. |
| Secondary button and chip | Panel surface and measured border; hover tint | Focus ring; error message appears separately, never red. |
| Text input and select | Panel, measured outline, visible label | Focus ring. Validation text appears below the input and focus returns to it. |
| Card and list row | Plain panel, hairline between rows | Link rows reach 44 px. Unavailable content retains retry or onward route. |
| Tab bar | Four labeled tabs, active tint and icon | 44 px minimum targets, fixed above safe area. Layout reserves bottom clearance. |
| Rescue banner | Neutral panel, prominent red **dial** control | Red button opens `tel:119`; content remains legible in dark mode. |
| Badge | Teal tint plus text label | Status is not conveyed by color alone. |
| Assistant button | Captain Cat avatar, desktop label | 56 px circle on phone above tabs; `aria-expanded` tracks panel. |

## Screen decisions

**Home.** Captain Cat identifies the guide, then the two choices answer the main question. “I need help” is a strong teal action; “I feel good” is quieter. Live weather carries its model provenance and Taiwan time. If it fails, Retry, Use my location, Other areas and Official warnings remain. Emergency 119/110 precede non-emergency 1990/tourism in DOM order.

**I need help.** The rescue call is first, then a compact heading, description field, microphone and Get guidance action. The decorative map hero is hidden, while the `h1` remains. Situation chips are available immediately below the main action. The first field is visible without scrolling past art.

**Guidance result.** Four labeled parts follow: what was understood and edit, do this now, steady yourself, ask Captain Cat. Reviewed offline steps precede AI chat. Source links, family contact, translation, reading and check-in follow. Checklist numbers and labels work without color alone.

**Explore.** Current model weather, area choice and GPS are followed by map, official trail closures and official road conditions. Weather error keeps Refresh and the official CWA warning link. GPS denial keeps manual area selection.

**Map.** The live map and offline save controls sit above the map. Radius changes show estimated storage; downloading shows progress and a cancel action. A failed map import offers Retry and the offline shelter directory. The map text warns that shelter and road data may be outdated.

**Assistant.** The avatar floats above the bottom navigation and opens a contained panel. Safety steps appear before AI text. If AI is unavailable, the offline steps remain and the full field guide is linked.

## Degraded and print behavior

Weather failure: retry and official warning link. GPS denied: use manual weather area or pan the map. Offline: saved guide and saved map areas remain; live information is marked unavailable. AI failure: use the already rendered offline steps and the full field guide. The print stylesheet removes controls and keeps the result checklist and emergency contact numbers, spelling out dial targets after telephone links.

Captain Cat scales from full greeting illustration to chat avatar to the small floating glyph. Images have a still alternative under reduced motion. Supported screen languages are English, Traditional Chinese and Vietnamese; free-form offline Vietnamese classification remains limited, so the pretranslated quick situations are the reliable offline Vietnamese path.

## Official contact verification

119 and 110: [National Fire Agency](https://www.nfa.gov.tw/cht/?code=list&ids=66). 1990 and language service hours: [National Immigration Agency](https://www.immigration.gov.tw/5382/5385/7445/7910/204893/). Vietnamese, Indonesian, Thai and Cambodian are available weekdays 09:00–17:00 excluding holidays; Chinese, English and Japanese are 24/7. 0800-011-765: [Tourism Administration](https://eng.taiwan.net.tw/m1.aspx?sNo=0002064).
