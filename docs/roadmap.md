# MVP roadmap

- [x] Repository foundation and layered architecture
- [x] Domain model and deterministic session transitions
- [x] Local persistence and alarm scheduling
- [x] Initial YouTube navigation gate using dynamic rules
- [x] Popup onboarding: mandatory weakness profile, purpose, session duration, recovery duration
- [x] Existing-tab lock overlay when a session is inactive or recovery is active
- [x] Recovery timing based on absolute timestamps (including delayed service-worker wake-ups)
- [x] CI workflow for typecheck, focused unit tests, and production build
- [ ] Verify configurable content-control selectors and autoplay behaviour against current YouTube markup
- [x] Add configurable controls for grayscale video, Shorts, comments, playlists, search suggestions, and recommendations
- [x] Add full-screen recovery overlay with a live countdown
- [ ] Harden SPA navigation and test tab lifecycle edge cases
- [x] Improve popup state presentation with live session/recovery countdown and disabled controls
- [ ] Further accessibility review of onboarding
- [ ] Manual Chrome installation and end-to-end verification

A checkbox is complete when the code exists. Browser-dependent items remain open until manually verified in Chrome. The extension is not yet a finished release.
