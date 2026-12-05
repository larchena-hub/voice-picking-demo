# Voice Picking — Portfolio Demo

A small React + TypeScript application that guides a user through fictional picking tasks using spoken prompts, speech recognition, typed commands, or buttons.

This is a **sanitized educational adaptation of an internship project**, prepared for portfolio review. It retains a selected early frontend workflow and generic speech-adapter code; the presentation, fixtures, command handling, and exception tests were revised for this edition. It is not a production system, a customer deployment, or a reproduction of a real warehouse.

## Run it

Install Node.js 22.12 or later, then:

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. No account, API key, environment file, or backend is required. Start with the on-screen controls; voice is off by default.

```sh
npm test          # workflow and intent tests
npm run lint      # static lint checks
npm run build     # TypeScript check and production bundle
npm run preview   # serve the built demo locally
```

## What to try

1. Select a stationery practice order and click **Begin next pick**.
2. Follow the location and item prompts; click the corresponding confirmation buttons.
3. Enter the requested quantity. An incorrect number opens a recoverable exception.
4. Click **Retry this task**, correct the quantity, and continue.
5. Try **Item not found**, then retry or skip. Skipped tasks remain visibly unresolved.
6. Repeat with typed commands such as `begin`, `arrived`, `confirmed`, `picked`, `two`, and `next`.
7. Optionally enable **Read prompts aloud** and pick a voice: two studio voices pre-recorded with ElevenLabs, or the browser voice. **Listen for commands** uses the browser's speech service in Chrome, Edge and Safari, and an on-device recognizer (Vosk, WebAssembly) in Firefox, Opera, Brave and others, where audio never leaves the browser. Allow microphone access if you choose to use speech input.

Browser support varies. Speech recognition may require internet access and may send audio to the browser's speech provider. Use fictional demonstration content only. The application itself has no server, analytics, transcript storage, remote images, or cloud API configuration. The button/typed-command path works without speech services.

### On-device speech recognition

Browsers without a working Web Speech service use [vosk-browser](https://github.com/ccoreilly/vosk-browser) with the small English model, restricted to the demo's command words. The 40 MB model is not committed; run `npm run fetch-model` once to download it into `public/vosk/`. It is only fetched by the page the first time someone turns on voice commands in one of those browsers.

### Pre-recorded voices

Every prompt the demo can speak (65 lines, including each wrong-quantity and missing-item message) was recorded once with ElevenLabs in two voices and ships as static MP3s in `public/voice/`. The running demo never calls ElevenLabs. `src/voiceService/promptCatalog.ts` walks the state machine to list the prompts; to re-record after changing a prompt:

```sh
ELEVENLABS_API_KEY=... npx tsx scripts/record-voices.ts
```

Only new or changed prompts are recorded. A prompt without a recording (for example a typed quantity above twelve) falls back to browser speech.

## Engineering demonstrated

- A pure, typed finite state machine controlling allowed transitions.
- A small, explicit speech-command vocabulary that rejects uncertain input.
- Numeric quantity validation; a generic “yes” cannot confirm a quantity.
- Recoverable mismatch and missing-item branches, with skipped work distinguished from completion.
- React coordination of prompts, speech input, cancellation, and manual fallback.
- Deterministic local fixtures and automated workflow tests.

The workflow is deliberately generic:

```text
Ready → Go to location → Confirm location → Pick item
      → Confirm quantity → Task complete → Next task
                         ↘ Exception → Retry / Skip
```

Two fictional practice orders contain three tasks each. Colored aisle names, stationery products, and all identifiers were created for this edition. Progress stays in memory; switching orders or refreshing starts fresh.

## Explore the source

| Folder | Purpose |
|---|---|
| `src/stateMachine/` | Workflow types, transitions, prompts, and command parsing |
| `src/mockData/` | Fictional JSON fixtures and lookup helpers |
| `src/voiceService/` | Generic browser speech adapters and cancellation counters |
| `src/hooks/` | React coordination of listening and speaking |
| `tests/` | Happy-path, exception, parser, immutability, and reset tests |
| `docs/` | Demo script, case study, and portfolio-use guidance |

See [the case study](docs/CASE_STUDY.md) and [the two-minute demo script](docs/DEMO_SCRIPT.md).

## Attribution and use

Luca Archenault contributed to the internship prototype from which this portfolio edition was adapted. This release was subsequently simplified and revised with AI-assisted tooling for public presentation; do not describe every change in this edition as Luca's sole-authored work.

This is a portfolio display edition, not a general open-source license. Ownership of the underlying work remains with its rights holder; publication permission is provided separately for the reviewed edition. Third-party packages remain under their respective licenses. See [portfolio-use guidance](docs/PORTFOLIO_USE.md).
