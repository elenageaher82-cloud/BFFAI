# Triana — Health Triage Portal

A clinical AI triage platform with a real-time animated 3D avatar, a forest-themed UI, and an
adaptive, intent-driven triage engine.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- React Three Fiber / drei / three.js — procedurally animated 3D avatar with viseme-driven lip
  sync (Web Speech Synthesis boundary events) and expression state machine
  (neutral / listening / concerned / priority)
- Web Speech API (`SpeechSynthesis` + `SpeechRecognition`) for voice output/input
- Zustand (persisted to `localStorage`) as the client-side data layer — see `src/lib/store.ts`
  for `UserProfile`, `TriageSession`, `TreatmentProgram`, `CollaborationNote`, `Booking`
- `qrcode` for generating QR entry points that load pre-configured treatment protocols

This is a self-contained demo/reference build: there is no backend server, so "compliance with
health data standards" is out of scope for this iteration. Wiring the same store interface to a
real backend (e.g. Postgres + an authenticated API) would be the next step for production use.

### Privacy

Do not enter real patient information in this demo.

- **Stored data** (profiles, triage answers, notes, bookings) is kept unencrypted in the browser's
  `localStorage`. The app has no server of its own to send it to.
- **Voice input** uses the browser's `SpeechRecognition` API. Some browsers, including Chrome,
  normally send the recorded audio to the browser vendor's servers for transcription, so spoken
  health information can leave the device. Typing instead avoids this.
- **Voice output** uses the browser's `SpeechSynthesis` API. Some voices (e.g. Chrome's "Google"
  voices) are generated remotely, in which case the text the avatar speaks, such as triage
  questions and protocol names, is sent to the voice provider. The app does not currently
  restrict itself to on-device voices.

## Key screens

| Screen | Route |
| --- | --- |
| Greeting (3D avatar overlay, voice/text input, QR entry) | `/` |
| Adaptive Flow UI | `/triage/[sessionId]` |
| QR protocol entry point | `/qr/[protocolId]` |
| Clinical capture / editable history | `/history` |
| Booking / calendar | `/booking` |
| Practitioner handoff report (read-only) | `/handoff/[sessionId]` |
| Collaboration feed (threaded messaging) | `/messages` |
| Practitioner session dashboard | `/dashboard` |
| Admin / practitioner portal (protocol config) | `/admin` |

## Adaptive triage logic

`src/lib/triageFlow.ts` defines the intake question graph plus a keyword/sentiment urgency
scanner. Free-text answers are scored for urgency; if the running score crosses a threshold (or
a red-flag option is chosen), the engine force-routes the session into a `priority-trigger` node
regardless of the normal graph wiring, and the avatar switches into its priority expression.

Repeat visitors are asked whether their status is unchanged; only an explicit "stable" confirmation
skips the full flow (see the Greeting page) — otherwise every visit goes through the complete
check-in, per the operational requirement.

## Local development

```bash
npm install
npm run dev
```

Demo accounts (see `/login`): a patient, a practitioner, and an admin — no password, this is a
local demo auth layer backed by the same Zustand store.
