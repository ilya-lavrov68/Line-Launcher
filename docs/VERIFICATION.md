# Verification status

## Current snapshot — 2026-11-17

- `npm run check` passed (`tsc -b --pretty false`).
- `npm test` passed: **439 total, 438 passed, 1 skipped, 0 failed**.
- `npm run build` passed. Vite reports the existing `skinview3d` chunk above its
  500 kB advisory threshold.
- `npm run doctor -- --frontend-only` and `npm run tauri -- --version` pass;
  frontend preflight now checks the published ESM entrypoints of Solar and
  MingCute instead of using CommonJS `require.resolve` against ESM-only packages.
- `npm run test:catalog` passed in Chromium: four-column desktop grid, flat
  catalogue, vertical overflow and two-column narrow layout.
- `npm run test:dock` passed at both viewport widths.
- `npm run test:ui` passed: **173 mocked IPC calls, 0 page errors**. The modal
  focus assertion now treats Base UI's hidden focus sentinel at a tab-cycle
  boundary as part of the modal focus scope.
- `npm run screenshots` regenerated and visually reviewed the complete gallery:
  **14 screenshots, six GIFs and six posters**, captured at native 1920×1080
  from Chromium `158.0.8127.0`, with zero page errors. The GIF frames use a
  chapter-shared palette and are recorded at 15 fps with longer reading pauses.
- `npm run visual-evidence:check` passed against the updated screenshot/GIF/poster
  hashes in `docs/visual-evidence.json`. `git diff --check` passed.

### Not verified in this environment

- The Fresh & Smooth Modrinth API metadata identifies release `1.4.0` for Fabric
  / Minecraft 1.20.1, but `npm run source:check-modrinth -- ICQPO4fX lsXm4sUN`
  could not download the release archive (`fetch failed`). This container also
  has no Java, `rustc`, or `cargo`, so an isolated pack install and game launch
  could not be performed. Do not treat that modpack as launch-tested.
- A user-provided Prism log for Minecraft 1.21.1 / NeoForge 21.1.267 identifies
  the main game JVM as Microsoft OpenJDK 21.0.7, an appropriate Java major for
  this Minecraft version. It also shows Quantified API launching separate
  `javaw.exe` Vulkan/OpenCL probes; these are auxiliary child processes, not
  per-mod JVM selection. The log does not expose Prism's configured executable
  path and contains no fatal JVM crash; Java selection remains unchanged.
  Missing registry entries and invalid compatibility recipes do appear in the
  log, but the game reaches a world and shuts down cleanly, so they do not
  establish the cause of any other reported crash.
- Full Rust and native desktop checks remain unverified because the Rust toolchain
  is absent.

The UI smoke and screenshots use the real React application with demo data and
mocked Tauri IPC. They do not prove native window behavior, Windows/WebView2,
real provider responses, production authentication, downloads, or a Minecraft
launch. Follow the open acceptance gates in [ROADMAP.md](ROADMAP.md).

The broader audit scope and implementation history are recorded in
[UI-AUDIT-ACTIONS.md](UI-AUDIT-ACTIONS.md).
