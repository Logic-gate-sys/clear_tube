# ClearTube

ClearTube is a Chrome extension that helps you use YouTube intentionally. It uses time-limited viewing sessions, a recovery period, and controls that reduce distractions.

> **Current status:** An installable MVP build is available from GitHub Actions. It is an early version, so expect occasional rough edges while browser and YouTube behaviour continues to be tested.

## Install ClearTube in Chrome

You do not need to install Node.js or build the project to try the current version.

1. Open the [latest successful ClearTube CI run](https://github.com/Logic-gate-sys/clear_tube/actions/runs/51476804917).
2. Scroll down to **Artifacts** and download **clear-tube-chrome-package**.
3. Extract the downloaded artifact. Inside it, find the versioned file named something like `clear-tube-0.1.0.zip`.
4. Extract that versioned ZIP too. The folder you need is the one containing `manifest.json`, `popup.html`, and the `assets` folder.
5. In Chrome, open [chrome://extensions](chrome://extensions).
6. Turn on **Developer mode**.
7. Select **Load unpacked** and choose the folder from step 4.
8. Open YouTube. You can also pin ClearTube from Chrome's Extensions menu for quick access.

**Important:** Keep the extracted extension folder where it is. If you move or delete it, Chrome will no longer be able to load the unpacked extension.

### Try it out

1. Select the ClearTube icon in Chrome.
2. Open the **Session** tab, enter what you intend to use YouTube for, choose a duration, and start your session.
3. When YouTube displays the access screen, choose to continue into your session.
4. Use the **Settings** tab to independently turn distraction-reducing controls on or off. Settings apply without starting or changing a session.
5. When your session ends, ClearTube pauses media and starts the recovery period.

If YouTube was already open during installation, refresh that tab after installing ClearTube.

## What the MVP includes

- Purpose-based, time-limited YouTube sessions.
- An access gate outside an active session.
- A recovery period after a session ends.
- Optional controls for grayscale, Shorts, comments, playlists, search suggestions, and recommendations.
- Local browser storage for session and preference data.

ClearTube currently targets YouTube in desktop Chrome. It is not published on the Chrome Web Store, so installation uses Chrome's **Load unpacked** developer workflow. This build does not update automatically; download a newer build and reload it from `chrome://extensions` when an update is available.

## Building from source

For contributors or anyone who wants to build the extension locally:

**Requirements:** Node.js 20.19 or newer and npm.

```bash
git clone https://github.com/Logic-gate-sys/clear_tube.git
cd clear_tube
npm install
npm run typecheck
npm test
npm run build
```

After the build succeeds, load the generated `dist/` directory in Chrome:

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. Choose the project's `dist/` directory.

## Troubleshooting

- **Chrome says the manifest is missing:** Select the inner extracted folder that directly contains `manifest.json`, not the downloaded artifact ZIP or its outer extraction folder.
- **ClearTube does not appear on an already-open YouTube tab:** Refresh the YouTube tab.
- **The extension does not load after moving the folder:** Return to `chrome://extensions`, remove the old unpacked entry, and load the extension again from its new location.
- **The artifact link is no longer available:** GitHub Actions artifacts expire. Open the repository's [Actions page](https://github.com/Logic-gate-sys/clear_tube/actions) and download the artifact from the latest successful run.

## Development notes

- The MVP targets YouTube only.
- Session and recovery rules are kept separate from Chrome APIs and page DOM.
- The extension uses Manifest V3.
- Session enforcement does not depend on AI.
- ClearTube is designed to make intentional use easier, not to claim that an extension can prevent someone from disabling it.

See [docs/architecture.md](docs/architecture.md), [docs/roadmap.md](docs/roadmap.md), and [CONTRIBUTING.md](CONTRIBUTING.md) for more detail.
