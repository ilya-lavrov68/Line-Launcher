# Screenshot and GIF preview research

## Tyliner desktop repository

Repository reviewed: [tryliner/desktop](https://github.com/tryliner/desktop).

The checked-out repository does not contain a screenshot-capture or GIF-generation pipeline. Its README embeds three committed static PNGs from `.github/assets/` (`home.png`, `album-v2.png`, and `lyrics-v2.png`). Searches of the scripts and workflows found no browser recording, screenshot automation, video conversion, or GIF toolchain. So there is no implementation there to copy for artifact-free capture or animated web previews; the repository demonstrates curated stills, not how they were captured.

## The Line Launcher capture workflow

This repository already has a more reproducible browser-rendered workflow:

- `scripts/screenshots.mjs` opens the actual React application in Chromium through Playwright, with a test-only Tauri IPC stub and deterministic demo-provider content. It captures at native 1920×1080 and stages the gallery before publishing, so a partial failed run does not replace the last complete gallery.
- `scripts/generate-guidebook-gifs.py` rejects frames unless they are exactly 1920×1080 (no upscaling), creates one shared 256-colour palette per chapter from representative frames, remaps all frames against that palette without dithering, and encodes the GIF with Pillow using recorded frame durations. Shared palettes prevent frame-to-frame colour shimmer; disabling dithering avoids noisy moving pixels. A still PNG poster is generated for each chapter.
- Guidebook capture runs at 15 fps. That is a practical compromise for smooth UI/cursor movement and bounded file size; short holds and purposeful cursor motion are preferable to recording long idle screens.
- The capture manifest stores image hashes, browser/version information, frame timings, and generated GIF/poster hashes. `npm run visual-evidence:check` catches stale or missing artifacts.
- Demo banners/icons are locally authored SVG-backed artwork, keeping captures deterministic and avoiding remote image-loading races.

For marketing exports, retain a high-quality still as the poster and provide a short, loopable animation only where motion adds meaning. If browser support permits, a carefully encoded MP4/WebM generally gives a smaller web preview than GIF; keep GIF as a compatibility or documentation format. Capture the real UI at target pixel dimensions, wait for fonts/images/layout to settle, use deterministic fixture data, disable transitions only for stills, and do not resize a low-resolution capture upward.
