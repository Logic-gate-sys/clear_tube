# Architecture

ClearTube uses a small layered architecture:

- `core/`: deterministic product rules, independent of Chrome and the DOM.
- `shared/domain/`: domain types and defaults.
- `infrastructure/`: Chrome storage and alarm adapters.
- `platforms/`: site-specific behaviour behind a platform contract.
- `extension/background/`: orchestration and browser enforcement.
- `app/popup/`: user-facing session controls.

The background service worker is authoritative. Persist absolute timestamps because Manifest V3 service workers can be suspended. Alarms wake the worker to transition active sessions into recovery and recovery into idle.

The initial navigation rule blocks YouTube main-frame navigation unless a session is active. The YouTube content script applies distraction-reduction controls. The next implementation pass must add an in-page lock overlay, harden existing-tab handling, and verify selectors against current YouTube markup.
