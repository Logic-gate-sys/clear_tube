# Architecture

ClearTube uses a small layered architecture:

- `core/`: deterministic product rules, independent of Chrome and the DOM.
- `shared/domain/`: domain types and defaults.
- `infrastructure/`: Chrome storage and alarm adapters.
- `platforms/`: site-specific behaviour behind a platform contract.
- `extension/background/`: orchestration and browser enforcement.
- `app/popup/`: separate Session and Settings views.

The background service worker is authoritative. Persist absolute timestamps because Manifest V3 service workers can be suspended. Alarms wake the worker to transition active sessions into recovery and recovery into idle.

YouTube navigation is allowed to load so the content script can install a full-screen access gate at `document_start`. The gate checks authoritative session state through the background worker. Every newly opened YouTube page first displays an entry screen: an active session offers an explicit Continue action and remaining-time display; idle state shows the session-start prompt; recovery state blocks the page with a live countdown. Once the user continues, a local deadline watcher and background alarm both enforce session expiry.

The popup separates session operations (purpose, duration, start) from persistent preferences (profile, recovery duration, grayscale, Shorts, comments, playlists, suggestions, and recommendations). Saving preferences does not start or modify a session.

The YouTube content controls remain isolated in `platforms/youtube`. Browser-dependent selector matching, SPA navigation, and lifecycle behaviour still require manual verification against current YouTube markup.
