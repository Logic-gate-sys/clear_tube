# MVP roadmap

- [x] Repository foundation and layered architecture
- [x] Domain model and deterministic session transitions
- [x] Local persistence and alarm scheduling
- [x] YouTube entry gate installed at document start
- [x] Active sessions require an explicit Continue action on every new YouTube page load
- [x] Idle and recovery states block the full page; recovery displays a live countdown
- [x] Session expiry is checked by both a page deadline watcher and the background alarm
- [x] Popup separates Session and Settings tabs
- [x] Saving preferences is independent from starting or changing a session
- [x] Configurable controls for grayscale video, Shorts, comments, playlists, search suggestions, and recommendations
- [x] Recovery timing based on absolute timestamps (including delayed service-worker wake-ups)
- [x] CI workflow for typecheck, focused unit tests, and production build
- [ ] Verify configurable content-control selectors and autoplay behaviour against current YouTube markup
- [ ] Harden SPA navigation and test tab lifecycle edge cases
- [ ] Further accessibility review of onboarding and popup navigation
- [ ] Manual Chrome installation and end-to-end verification

A checkbox is complete when the code exists. Browser-dependent items remain open until manually verified in Chrome. The extension is not yet a finished release.
