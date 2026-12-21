# Verification status

## Current snapshot — 2026-11-17

- `npm run check` passed (`tsc -b --pretty false`).
- `npm run version:check` passed: **0.16.8** is synchronized across all five versioned metadata files.
- `npm test` passed: **451 passed, 1 skipped, 0 failed** (452 total), including regression coverage for compact detail lists, guidebook overflow, collapsing/animated errors, modal backdrops and cursor tooltips.
- `npm run build` passed. Vite still reports the `skinview3d` chunk above its 500 kB advisory threshold.
- `npm run test:catalog` passed in Chromium: four-column desktop grid, flat catalogue, vertical overflow and narrow layout.
- `npm run test:dock` passed at both viewport widths.
- `npm run test:ui` passed: **174 mocked Tauri IPC calls, 0 page errors**. It also checks the visible error's compact layout shift/collapse, cursor tooltip placement/follow/focus, guidebook scroll bounds and text blur fade at 1103×720 and 800×560, and aligned About metadata fitting at 385×399.
- `npm run browser:restore` completed with the npm-registry Chromium fallback after the Playwright CDN connection failed. `npm run screenshots` regenerated and visually reviewed **15 screenshots, six GIFs and six posters**, captured at native 1920×1080 from Chromium 158, with zero page errors. GIF frames use a chapter-shared palette at 15 fps with longer reading pauses.
- `npm run visual-evidence:check` passed against the refreshed screenshot/GIF/poster hashes in `docs/visual-evidence.json`; `git diff --check` passed.

### Not verified in this environment

- Full Rust and native desktop checks remain unverified: this container has no
  `cargo` or Rust toolchain. The Rust dashboard configuration unit test is in
  `src-tauri/src/line/config.rs` but could not be executed here.
- The Fresh & Smooth Modrinth API metadata identifies release `1.4.0` for Fabric
  / Minecraft 1.20.1, but `npm run source:check-modrinth -- ICQPO4fX lsXm4sUN`
  could not download the release archive (`fetch failed`). This container also
  has no Java, so an isolated pack install and game launch could not be performed.
- A user-provided Prism log for Minecraft 1.21.1 / NeoForge 21.1.267 identifies
  the main game JVM as Microsoft OpenJDK 21.0.7, an appropriate Java major for
  this Minecraft version. It also shows Quantified API launching separate
  `javaw.exe` Vulkan/OpenCL probes; these are auxiliary child processes, not
  per-mod JVM selection. The log does not expose Prism's configured executable
  path and contains no fatal JVM crash; Java selection remains unchanged.
  Missing registry entries and invalid compatibility recipes do appear in the
  log, but the game reaches a world and shuts down cleanly, so they do not
  establish the cause of any other reported crash.

The UI smoke and screenshots use the real React application with demo data and
mocked Tauri IPC. They do not prove native window behavior, Windows/WebView2,
real provider responses, production authentication, downloads, or a Minecraft
launch. Follow the open acceptance gates in [ROADMAP.md](ROADMAP.md).

The broader audit scope and implementation history are recorded in
[UI-AUDIT-ACTIONS.md](UI-AUDIT-ACTIONS.md).
