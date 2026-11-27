# StreamShield — Universal Video Ad Interruption Manager (Chrome Extension MV3)

**StreamShield** is a production-grade, privacy-first Chrome Extension (Manifest V3) built in strict TypeScript that automatically detects video advertisement interruptions and activates technically supported player controls (accessible Skip buttons, optional safe non-DRM playback acceleration, or audio mute fallback with guaranteed post-ad restoration).

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Build Directories (`dist/prod` vs `dist/dev`)](#build-directories)
3. [Step-by-Step Installation in Google Chrome](#step-by-step-installation-in-google-chrome)
4. [How to Run & Use StreamShield](#how-to-run--use-streamshield)
5. [Building, Testing & Local Development](#building-testing--local-development)
6. [Debugging & Troubleshooting](#debugging--troubleshooting)
7. [Supported Platforms & Documented Limitations](#supported-platforms--documented-limitations)
8. [Architecture](#architecture)
9. [Permissions & Privacy Guarantees](#permissions--privacy-guarantees)

---

## Prerequisites

- **Google Chrome** (**version 116 or newer**) — also compatible with Chromium-based desktop browsers (Brave, Edge, Arc, Vivaldi).
- **Node.js 20+** (`npm`) to compile the TypeScript bundles into `dist/` and run tests.
- **Python 3** *(optional — only needed if regenerating PNG icons via `npm run icons`)*.

---

## Build Directories

Running `npm run build` compiles TypeScript source (`src/`) into two ready-to-load extension folders:

- **Production Build (Recommended for normal viewing):**
  ```text
  dist/prod
  ```
  *(Minified bundles, stripped sourcemaps, smallest footprint.)*

- **Development Build (Recommended for debugging):**
  ```text
  dist/dev
  ```
  *(Unminified bundles, inline sourcemaps mapping back to `src/*.ts`, `[DEV]` badge title.)*

> **Important:** Always load **`dist/prod`** or **`dist/dev`** in Chrome — do **not** load the repository root directly, because Chrome executes the compiled JS files inside `dist/`.

---

## Step-by-Step Installation in Google Chrome

### Step 1: Clone, Install & Build the Extension

Open a terminal in the repository folder (or clone fresh from GitHub) and run:

```bash
git clone https://github.com/Marburg7/StreamSheild.git
cd StreamSheild
npm install
npm run build
```

This compiles both `dist/dev` and `dist/prod` and copies `manifest.json`, icons, HTML, and CSS cleanly.

### Step 2: Open Chrome Extensions Manager

1. Launch **Google Chrome**.
2. Type the following into the address bar and press **Enter**:
   ```text
   chrome://extensions
   ```

### Step 3: Turn On Developer Mode

1. Look at the **top-right corner** of the `chrome://extensions` page.
2. Toggle **Developer mode** **ON**.
3. Three buttons will appear at the top left: **Load unpacked**, **Pack extension**, and **Update**.

### Step 4: Load the Unpacked Extension

1. Click **Load unpacked**.
2. In the folder picker inside your `StreamSheild` directory, select:
   - **`dist/prod`** *(for daily use)*, **or**
   - **`dist/dev`** *(for development/debugging)*.
3. Click **Select** / **Open**.
4. Confirm **StreamShield — Universal Video Ad Interruption Manager (1.0.0)** appears in the list with its toggle switched **ON** and zero error cards.

### Step 5: Pin StreamShield to the Chrome Toolbar (Recommended)

1. Click the **Extensions puzzle icon** (🧩) in the top-right corner of Chrome.
2. Locate **StreamShield** in the list.
3. Click the **Pin icon** (📌) next to it so you can open the live status dashboard in one click.

---

## How to Run & Use StreamShield

### 1. Automatic Activation on Supported Platforms

Once installed and enabled, StreamShield automatically injects at `document_start` (across main pages and embedded player frames) on:

- **YouTube** (`youtube.com` — Watch, Shorts, Search/Home navigation, and embedded players)
- **JioHotstar / Hotstar / JioCinema** (`hotstar.com`, `jiohotstar.com`, `jiocinema.com` — VOD & Live Sports)
- **Amazon Prime Video** (`primevideo.com`, `amazon.*/gp/video/*`)
- **Netflix** (`netflix.com`)
- **Sony LIV** (`sonyliv.com`)
- **ZEE5** (`zee5.com`)
- **Hulu** (`hulu.com`)
- **Disney+** (`disneyplus.com`)

> **Already had tabs open?** Refresh (`Cmd+R` on macOS / `Ctrl+R` on Windows/Linux) any streaming tabs that were already open *before* you loaded StreamShield so Chrome attaches the content scripts.

### 2. Verify StreamShield Is Active

1. Open any video on YouTube (or another supported platform).
2. Click the pinned **StreamShield** icon in your Chrome toolbar.
3. Inspect the live dashboard:
   - **Site & Host:** Shows the detected platform (e.g., `YouTube`, `youtube.com`).
   - **Platform & Player:** Shows `YouTube · Player Active` once the `<video>` element mounts.
   - **Status Badge:** Shows **Content Playing** (green) during normal playback, **Ad Active** / **Skip Available** (violet, pulsing) during ads, or **Unsupported Ad** (amber) when an ad has no client skip control and mute fallback is disabled.
   - **Current Action:** Shows real-time state (`Clicking Skip…`, `Skip Verified`, `Muted · Waiting`, `Playback Restored`).
   - **Toolbar Icon Badge:** Displays `AD` while an ad is active and `OFF` if StreamShield is paused.

### 3. Ad Handling Priority Order

When StreamShield detects an advertisement:

1. **Accessible Skip Controls (Highest Priority):** Automatically clicks *Skip Ad* / *Skip Advertisement* controls once available. Controls like *Skip Intro*, *Skip Recap*, *Skip Credits*, *Skip 10s*, and *Next Episode* are explicitly excluded.
2. **Verified Skip Accounting:** StreamShield waits until the ad ends, the skip control disappears, or the ad pod advances before counting a skip as **Skipped**. Failed synthetic clicks are never falsely reported as skipped.
3. **Adaptive VOD Ad Speed-Up:** Accelerates VOD ads up to `16x` native Chromium `playbackRate` (`20x–30x` hybrid forward-stepping on seekable non-DRM clips), with automatic DRM step-down (`16x -> 8x -> 4x -> 2x -> 1.5x`), stability healing, MSE rebuffer pause, `10s` cooldown recovery, honest `Ad muted (DRM 1x)` fallback when Widevine locks speed to `1.0x`, and guaranteed post-ad restoration. Live streams always stay strictly at `1.0x`.
4. **Audio Mute Fallback & Discreet Status Pill:** Mutes unskippable breaks or countdown periods, displays a minimal non-blocking Shadow-DOM status pill in the player corner, and restores your exact pre-ad mute state, volume, and playback speed when content resumes (including across dual-video ad-to-feature swaps). If you manually unmute an ad, StreamShield respects your choice for that ad.

### 4. Enable StreamShield on Other Streaming Websites (Generic Adapter)

For privacy and least-privilege security, StreamShield does **not** run on arbitrary websites unless you explicitly approve a site:

**Option A — One-Click from the Popup:**
1. Open the streaming site (for example, Tubi or Crunchyroll) in Chrome.
2. Click the **StreamShield** toolbar icon.
3. Click **Enable** next to *"Enable generic detector on this site"*.
4. Approve Chrome's single-origin permission prompt. StreamShield injects immediately and remembers the site across browser restarts.

**Option B — From Settings:**
1. Click **Settings** in the popup footer (or right-click the toolbar icon → **Options**).
2. Under **Additional Streaming Websites (Generic Adapter)**, enter a domain (e.g. `tubitv.com`) and click **Add Website**.
3. Approve the permission prompt. You can click **Remove** next to any custom domain anytime to revoke access.

### 5. Configure Settings

Open **Settings** from the popup to configure:
- **Master Enable** & **Automatic Ad Handling** toggles
- **Auto-Skip** & **Skip Activation Delay** (`0 ms` to `450 ms`)
- **Audio Mute Fallback** & **Status Pill Overlay**
- **Ad Speed-Up** (`Off (1x)` or `2x`–`30x` — up to `16x` native Chromium rate; `20x–30x` applies guarded forward stepping on seekable non-DRM ads; automatically steps down on DRM clamps and protects live streams)
- **Live Stream Protection** (prevents modifying live-edge rates)
- **Desktop Skip Notifications** (requests optional `notifications` permission only when turned on)
- **Per-Platform Controls & Limitations** (enable/disable each platform individually and review its exact capabilities/limitations)
- **Reset All Statistics** & **Diagnostic Debug Mode**

---

## Building, Testing & Local Development

Run all commands from the repository root directory:

```bash
cd StreamSheild
```

### Build & Validate

```bash
npm run typecheck          # Strict TypeScript compiler check (tsc --noEmit)
npm run build              # Compile both dist/dev and dist/prod
npm run build:dev          # Compile dist/dev only (unminified + sourcemaps)
npm run build:prod         # Compile dist/prod only (minified)
npm run validate           # Validate MV3 manifests, permissions, CSP, assets, and JS syntax
npm run icons              # Regenerate assets/icons/ PNGs (requires Python 3)
```

### Run Automated Tests

```bash
npm run test:unit          # Vitest unit tests (14-state FSM, PlayerManager, DOM/ShadowDOM, Config, Stats, 9 Adapters)
npm run test:integration   # Vitest mock integration scenarios (no-ad, pre/mid/post-roll, pods, SPA nav, recovery)
npm run test:browser       # Playwright real Chromium MV3 extension tests against dist/prod
npm test                   # Run unit, integration, and browser test suites
```

### Workflow After Editing `src/`

1. Recompile the extension:
   ```bash
   npm run build && npm run validate
   ```
2. Open `chrome://extensions` and click the **Reload** (↻) button on the **StreamShield** card.
3. Refresh open streaming tabs so updated content scripts attach.

---

## Debugging & Troubleshooting

### Debugging Tools

1. **In-Extension Debug Diagnostics:** Open **Settings** → toggle **Diagnostic Debug Mode** ON to reveal the live **Debug Diagnostics** panel showing timestamped state-machine transitions and adapter events.
2. **Content Script Console Logs:** With **Diagnostic Debug Mode** enabled, open Chrome DevTools (`Cmd+Option+I` / `F12`) on a streaming tab and filter the Console by `[StreamShield]`.
3. **Service Worker Inspector:** Go to `chrome://extensions` and click **Inspect views: service worker** on the **StreamShield** card to inspect background messages, storage writes, and verify zero runtime errors.
4. **Source-Mapped Debugging:** Load `dist/dev` unpacked instead of `dist/prod` so DevTools maps stack traces directly to `src/*.ts`.

### Common Issues

| Issue | Resolution |
| --- | --- |
| Popup says **"Reload tab to attach"** | The streaming tab was already open before installing/reloading StreamShield. Refresh the tab (`Cmd+R` / `Ctrl+R`). |
| Popup shows **"Generic Site"** on a website | Click **Enable** in the popup to grant scoped permission for that website's generic video adapter. |
| Chrome says **"Manifest file is missing or unreadable"** | Make sure you selected `dist/prod` (or `dist/dev`) inside the repo in **Load unpacked**, not the repository root folder. |
| Toolbar badge shows **`OFF`** | StreamShield is paused globally or disabled for the current platform in Popup/Settings. |
| Ad plays without skipping on Live TV / OTT | Check the platform's documented limitations in **Settings** — many live/DRM streams use SSAI without a client-side skip control, so StreamShield applies mute fallback rather than skipping. |

---

## Supported Platforms & Documented Limitations

StreamShield uses independent, modular platform adapters implementing `StreamingPlatformAdapter`:

| Platform | Adapter | Native Skip | Mute Fallback | Speed-Up (VOD) | Live-Aware | DRM-Safe | Key Limitations |
| --- | --- | :---: | :---: | :---: | :---: | :---: | --- |
| **YouTube** | `src/platforms/youtube` | Yes | Yes | Yes | Yes | N/A | Server-side stitched (SSAI) breaks lacking player skip controls or DOM ad markers cannot be skipped client-side. |
| **JioHotstar** | `src/platforms/jiohotstar` | Yes | Yes | Yes (VOD) | Yes | Yes | Live sports SSAI breaks stay strictly at 1.0x with mute fallback; VOD ads accelerate up to 16x/30x with DRM step-down & cooldown recovery. |
| **Amazon Prime Video** | `src/platforms/prime-video` | Yes | Yes | Yes (VOD) | Yes | Yes | Live streams stay at 1.0x; VOD breaks attempt permitted acceleration (with DRM step-down, buffer wait, and cooldown recovery) and mute fallback. Skip Intro/Recap are excluded. |
| **Netflix** | `src/platforms/netflix` | Yes (when exposed) | Yes | No | N/A | Yes | Ad-supported tier uses strict Widevine DRM breaks fixed at 1.0x; handled via mute fallback, HUD detection & Skip Ad clicks when exposed. |
| **Sony LIV** | `src/platforms/sony-liv` | Yes | Yes | Yes (VOD) | Yes | Yes | Live sports SSAI breaks stay strictly at 1.0x with mute fallback; VOD ads attempt speed-up (with DRM step-down) and IMA/VAST skip clicks. |
| **ZEE5** | `src/platforms/zee5` | Yes | Yes | Yes (VOD) | Yes | Yes | Live TV channels stay strictly at 1.0x with mute fallback; VOD breaks attempt permitted speed-up (with DRM step-down) and Skip Ad clicks. |
| **Hulu** | `src/platforms/hulu` | Yes (when exposed) | Yes | Yes (VOD) | Yes | Yes | Live TV stays strictly at 1.0x; VOD commercial pods attempt permitted speed-up (with DRM step-down) or mute fallback. |
| **Disney+** | `src/platforms/disney-plus` | Yes (when exposed) | Yes | No | Yes | Yes | Uses Shadow-DOM piercing inside `disney-web-player`; strict Widevine breaks stay at 1.0x and rely on mute fallback. |
| **Other Compatible Sites** | `src/platforms/generic` | Yes | Yes | Yes | Yes | Yes | Lowest-priority fallback; activates only on sites granted explicit optional host permission displaying recognizable ad UI or Skip Ad controls. |

---

## Architecture

```text
StreamSheild/
├── LICENSE
├── .gitignore
├── manifest.json                 # Source MV3 manifest template
├── package.json                  # TypeScript, esbuild, Vitest, Playwright scripts
├── tsconfig.json                 # Strict TypeScript compiler configuration
├── assets/icons/                 # 16, 32, 48, 128px PNG icons
├── src/
│   ├── shared/                   # Shared TS types, constants, capabilities, Chrome storage wrapper
│   ├── utils/                    # Privacy-safe logger + ring buffer, timing, Shadow-DOM utils, errors
│   ├── core/
│   │   ├── ad-engine.ts          # Centralized engine: verified skip confirmation & pod transitions
│   │   ├── ad-state-machine.ts   # 14-state deterministic FSM
│   │   ├── player-manager.ts     # Pre-ad snapshot, mute/speed-up, manual unmute guard & restoration
│   │   ├── platform-registry.ts  # Priority-ordered adapter resolver
│   │   ├── settings-manager.ts   # Settings merge + DRM/live capability enforcement
│   │   ├── statistics-manager.ts # Serialized honest stats persistence
│   │   ├── overlay.ts            # Minimal Shadow-DOM status pill
│   │   └── event-bus.ts          # Typed pub/sub bus
│   ├── platforms/                # 9 independent platform adapters + register-platforms.ts
│   ├── content/                  # Early document_start entry, PlayerDiscovery, NavigationObserver
│   ├── background/               # MV3 service worker (session status, stats, badges, custom origins)
│   ├── popup/                    # Dark-mode live dashboard
│   └── settings/                 # Full settings, limitations view, custom origins & debug diagnostics
├── styles/                       # Dark theme tokens, popup, settings & overlay CSS
├── scripts/                      # build.mjs, validate-extension.mjs, generate-icons.py
├── tests/
│   ├── unit/                     # Vitest unit tests
│   ├── integration/              # Vitest AdEngine mock scenario matrix
│   └── browser/                  # Playwright real Chromium MV3 extension tests
└── dist/                         # Generated by `npm run build` (gitignored)
    ├── dev/                      # Compiled development extension (load unpacked)
    └── prod/                     # Compiled production extension (load unpacked)
```

---

## Permissions & Privacy Guarantees

| Permission | Why It Is Needed |
| --- | --- |
| `storage` | Persists user settings, custom site list, and local ad statistics (`chrome.storage.local` + `chrome.storage.session`). |
| `scripting` | Registers and injects content scripts on user-approved optional streaming domains. |
| `activeTab` | Queries active tab status when the user opens the StreamShield popup. |
| `notifications` *(optional)* | Requested **only** if you turn on Desktop Skip Notifications in Settings. |
| `host_permissions` | Strictly scoped to the 8 explicitly supported streaming domains (`youtube.com`, `primevideo.com`, `amazon.*/gp/video/*`, `hotstar.com`, `jiohotstar.com`, `jiocinema.com`, `netflix.com`, `sonyliv.com`, `zee5.com`, `hulu.com`, `disneyplus.com`). |
| `optional_host_permissions` | Requested per-domain **only** when you click **Enable** on a generic site. |

StreamShield collects **zero** browsing history, video titles, watch history, analytics, or personal data, and makes **zero** external network requests.
