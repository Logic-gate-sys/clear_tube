# ClearTube

ClearTube is a Chrome extension that helps people use YouTube intentionally. It combines time-bounded sessions, a recovery period, and distraction-reducing YouTube controls.

## Current scope

The MVP targets **YouTube only**. Platform-specific behaviour lives under `src/platforms/youtube`; session and recovery rules live in `src/core` and do not depend on Chrome APIs or page DOM.

## Development

Requirements: Node.js 20.19+ and npm.

```bash
npm install
npm run typecheck
npm test
npm run build
```

Load the unpacked extension from the generated `dist/` directory at `chrome://extensions` with Developer mode enabled.

## Product principles

- Make intentional use easy and unplanned consumption harder.
- Enforce timers and recovery deterministically; AI is not part of the enforcement path.
- Keep session data local to the browser.
- Make impulsive overrides inconvenient, without pretending an extension can prevent a user from disabling it.
- Keep platform adapters separate so future platforms do not change the session engine.

## Status

Early MVP foundation. Navigation enforcement, onboarding, and the full lock/recovery experience are being implemented incrementally. Do not treat this initial foundation as a finished release.

See [docs/architecture.md](docs/architecture.md), [docs/roadmap.md](docs/roadmap.md), and [CONTRIBUTING.md](CONTRIBUTING.md).
