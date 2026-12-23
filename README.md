# ClearTube

ClearTube is a Chrome extension that helps people use YouTube intentionally. It combines time-bounded sessions, a recovery period, and distraction-reducing YouTube controls.

## Current scope

The MVP targets **YouTube only**. Platform-specific behaviour lives under `src/platforms/youtube`; session and recovery rules live in `src/core` and do not depend on Chrome APIs or page DOM.

Every YouTube page load first displays a full-screen access gate. If a session is active, the user must explicitly continue and the remaining session time is shown. If there is no active session, YouTube stays blocked. When a session expires, the recovery countdown takes over the full screen.

The extension popup has separate **Session** and **Settings** tabs. Session controls manage the purpose and duration of a session. Settings independently manage grayscale, Shorts, comments, playlists, suggestions, recommendations, profile, and recovery duration. Saving settings does not start or alter a session.

## Development

Requirements: Node.js 20.19+ and npm.

```bash
npm install
npm run typecheck
npm test
npm run build
```

Load the unpacked extension from the generated `dist/` directory at `chrome://extensions` with Developer mode enabled.

## Downloading a distributable

Every successful GitHub Actions run publishes two artifacts. You can download them from the run in the repository's **Actions** tab:

1. Open the latest successful **CI and Release** run.
2. Scroll to **Artifacts**.
3. Download **`clear-tube-dist`** for the raw production build, or **`clear-tube-chrome-package`** for the ZIP package.
4. Extract the downloaded artifact/package. If you downloaded the dist artifact, use the extracted folder that contains `manifest.json`; if you downloaded the Chrome package, extract its ZIP and use the resulting folder.
5. In Chrome, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select that folder.

CI artifacts are retained for 30 days. For a versioned package, open the repository's **Releases** page and download the `clear-tube-X.Y.Z.zip` asset.

### Releasing a new version

1. Update the version in both `package.json` and `public/manifest.json`.
2. Merge the change to `main` after CI passes.
3. Create and push a matching version tag, for example:

```bash
git tag v0.1.1
git push origin v0.1.1
```

The tagged workflow checks that the tag matches the package version, reruns verification, builds the ZIP, and creates a GitHub Release with the distributable attached.

### Automatic updates

A GitHub Release is a download channel, not an automatic Chrome update channel. Extensions installed using **Load unpacked** must be updated manually.

For automatic updates for ordinary Chrome users, ClearTube must be published to the **Chrome Web Store**. Users install it once from the Store; Chrome then checks for and installs Store-published updates. Store publishing requires a Chrome Web Store developer account and publisher credentials. The release ZIP produced here is the build artifact that can be uploaded for a Store submission; it does not itself enable automatic updates.

## Product principles

- Make intentional use easy and unplanned consumption harder.
- Enforce timers and recovery deterministically; AI is not part of the enforcement path.
- Keep session data local to the browser.
- Make impulsive overrides inconvenient, without pretending an extension can prevent a user from disabling it.
- Keep platform adapters separate so future platforms do not change the session engine.

## Status

The access gate and separated popup navigation are implemented in code. Browser-dependent YouTube selectors, SPA behaviour, and lifecycle edge cases still require manual Chrome verification.

See [docs/architecture.md](docs/architecture.md), [docs/roadmap.md](docs/roadmap.md), and [CONTRIBUTING.md](CONTRIBUTING.md).
