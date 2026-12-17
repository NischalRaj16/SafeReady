# SafeReady team handoff

Raj’s classifier runs in the browser. It recognizes reported signs of earthquakes, fire, tsunami, flooding, landslides, severe weather, injury, entrapment and lost hikers. It can match several hazards and needs in one report. People can type in English or Traditional Chinese. The UI language controls the language of the response independently of the report.

## Run the milestone

Run the following with Node from the SafeReady project directory.

```sh
node --input-type=module -e "import {classify} from './dist/engine.mjs'; import {createHandoff} from './integration/handoff.mjs'; console.log(JSON.stringify(createHandoff(classify('The building shook so hard, I’m really scared, and I can’t reach my brother.')), null, 2))"
node --test tests/engine.test.mjs
```

The milestone recognizes an earthquake report, distress and a request to reach family. Past-tense shaking produces aftershock precautions. Ongoing shaking produces immediate protective actions. The classifier returns display text in `labels` and stable identifiers in `hazards` and `needs`. It includes source links alongside its preparedness guidance.

## Parsa’s retrieval adapter

Call `createHandoff(assessment, evidence)` to build a local object. Validate it against `handoff.schema.json` at the adapter boundary using a Draft 2020-12 validator with date-time and URI format checking. The default evidence list is empty. No raw report, coordinates, media, recipient details or phone numbers are required. The adapter should send data externally only after the user approves the exchange.

Map verified public records to the evidence fields before calling the builder. Keep the publishing agency, affected area, source URL, issue time and retrieval time. Preserve the original time zone or use UTC with an offset. Use null for an absent timestamp or area. Determine each record’s status from the issuing feed, fetch outcome and expiry rules. Preserve stale or uncertain status even when the last fetch succeeded. A successful empty feed cannot establish that no emergency exists.

The `understand` and `guide` prompts in `handoff.mjs` are templates for a future model adapter. Supply each trusted instruction separately from the serialized handoff. Check response fields, citation IDs and any source URL against the evidence supplied. Keep the deterministic steps available if retrieval, validation or generation fails.

## Lena’s interaction adapter

Lena’s trained `emotion_roberta_base_v2` is now integrated into the field guide for free-form English text. `emotion_worker.py` loads the saved model locally; `emotion.mjs` exposes a loopback-only endpoint and `app.mjs` shows the suggested tone after Raj’s immediate safety assessment. The five possible labels are Calm, Anger, Sadness, Anxiety and Panic. The model result is deliberately separate from Raj’s hazard, need and urgency fields, so an emotion prediction cannot lower an emergency priority. It does not classify the Vietnamese and Traditional Chinese views or illustrative quick situations. The generated 300-message test set scored 0.90895 macro-F1 on this installation; see the project README for limitations and rerun instructions.

Render urgent safety actions first. An expressed feeling can trigger a short acknowledgement. Grounding needs a separate positive safety confirmation from the user. `familyDraftRequested` permits offering a draft. The person still chooses a recipient, reviews every detail, opens their chosen messaging app and sends from there. Location and media each require separate choices. `support` and `connect` provide model templates if a future adapter needs them.

The urgency value describes the rule match. It cannot certify the user’s surroundings, determine whether a medical condition is serious, or verify a live incident. The local dictionary can miss slang, indirect reports, complex negation, timeline changes and unsupported languages. Preserve the manual emergency contact controls for every result. Taiwan emergency specialists and bilingual reviewers should validate the guidance and tests before public operational use.
