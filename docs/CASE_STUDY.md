# Case study: a voice-guided task workflow

## The problem

A spoken interface needs more than speech-to-text. It must translate a user's words into a valid action, preserve the current task when input is uncertain, and offer a usable fallback when a microphone or speech service is unavailable.

## This demonstration

A user follows a fictional stationery order: locate an item, confirm arrival, pick it, and report the quantity. The state machine determines which actions are valid. React renders the current prompt; browser speech is an optional input/output layer over the same transitions used by buttons and typed commands.

## Decisions worth discussing in an interview

- **Explicit states:** workflow rules remain separate from UI components and browser APIs.
- **Narrow command vocabulary:** exact recognized phrases prevent “not picked” from being treated as “picked.”
- **Real quantity input:** a spoken number is validated instead of treating “yes” as proof of the requested quantity.
- **Recoverable exceptions:** retry stays on the current task; skipping records unresolved work rather than silently completing it.
- **Cancellation:** asynchronous speech from an earlier task must not move the new task forward.
- **Fictional fixtures:** small deterministic datasets make edge cases reproducible without exposing operational data.

## Suggested résumé wording

“Contributed to a React/TypeScript voice-guided picking prototype, implementing and testing state-driven task interactions, speech-command handling, and manual fallback; portfolio includes a sanitized educational adaptation with fictional data.”

Adjust this sentence to match the components you personally worked on. Do not add throughput, accuracy, latency, deployment, or business-impact claims without evidence you have permission to share.

## Honest scope

The public edition demonstrates a selected frontend workflow. It does not include production integrations, authentication, multi-user work allocation, database persistence, barcode validation, or deployment infrastructure. It should not be presented as a complete production warehouse platform or an exact copy of the original internship deliverable.

The early workflow and browser adapters were retained selectively; the fixtures, interface, and portions of command/exception handling were revised during preparation of this edition. Be clear about your original contribution and subsequent adaptation when discussing the work.
