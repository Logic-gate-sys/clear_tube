# Contributing

## Principles

1. Keep core session rules independent of Chrome and the DOM.
2. Put site-specific selectors and behaviour under `src/platforms/<platform>`.
3. Persist absolute timestamps, not in-memory countdowns.
4. Prefer a small number of meaningful tests over broad, redundant test suites.
5. Do not collect browsing history remotely by default.

## Checks

Run `npm run typecheck`, `npm test`, and `npm run build` before submitting changes.

## Adding a platform

Implement the platform contract in `src/platforms/contracts`, isolate selectors and page integration under `src/platforms/<platform>`, and reuse the core session engine. Do not add platform-specific conditions to the session service.
