import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const read = (file: string) =>
  readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

const indexCss = read("src/index.css");

function componentFiles(
  directory: URL = new URL("../src/components/", import.meta.url),
): URL[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = new URL(
      `${entry.name}${entry.isDirectory() ? "/" : ""}`,
      directory,
    );
    return entry.isDirectory()
      ? componentFiles(path)
      : entry.name.endsWith(".tsx")
        ? [path]
        : [];
  });
}

test("there is one design and no way to ask for another", () => {
  // A previous version shipped two looks: a legacy sheet plus an override sheet,
  // and a `VITE_LINE_THEME=old` build that produced the old one. That second
  // look was maintained, screenshot, documented and tested for a rollback nobody
  // performed — pure weight. This test is the guard against it coming back in
  // pieces: no attribute, no module, no build flag, no sandbox.
  const sources = [
    "src/index.css",
    "index.html",
    "src/App.tsx",
    "src/index.tsx",
    "src/components/line/ServerDetail.tsx",
    "src/components/line/LineLauncher.tsx",
  ];
  for (const file of sources) {
    assert.doesNotMatch(
      read(file),
      /data-theme/,
      `${file} still scopes a theme`,
    );
  }
  assert.equal(
    (indexCss.match(/^:root \{/gm) ?? []).length,
    1,
    "one palette block; a second one is a second design",
  );
  for (const gone of [
    "src/styles/themes.css",
    "src/lib/line/theme.ts",
    "src/components/line/ThemeProvider.tsx",
    "src/preview.tsx",
    "preview.html",
    "scripts/serve-design.mjs",
  ]) {
    assert.equal(
      existsSync(new URL(`../${gone}`, import.meta.url)),
      false,
      gone,
    );
  }
  // The design sandbox existed to compare the two looks side by side.
  assert.equal(
    (JSON.parse(read("package.json")) as { scripts: Record<string, string> })
      .scripts.design,
    undefined,
    "npm run design has nothing left to show",
  );
  assert.doesNotMatch(read("vite.config.ts"), /preview\.html|appType: "mpa"/);
});

test("the palette keeps the slots the components already use", () => {
  // Same names as the shadcn primitives expect, plus the ones this design
  // introduced. One block, so a preset only has to override values.
  for (const slot of [
    "--background",
    "--foreground",
    "--card",
    "--popover",
    "--primary",
    "--primary-foreground",
    "--secondary",
    "--muted",
    "--muted-foreground",
    "--accent",
    "--destructive",
    "--border",
    "--input",
    "--ring",
    "--sidebar",
    "--sidebar-border",
  ]) {
    assert.match(
      indexCss,
      new RegExp(`\\n\\s{2}${slot}:`),
      `${slot} must be declared`,
    );
  }
  for (const token of [
    "--fill",
    "--fill-subtle",
    "--fill-hover",
    "--fill-strong",
    "--surface-panel",
    "--line-hairline",
    "--line-accent",
    "--line-online",
    "--line-offline",
    "--line-update",
    "--radius-micro",
    "--radius-control",
    "--radius-item",
    "--radius-panel",
    "--radius-pill",
    "--ease-line",
    "--line-canvas",
  ]) {
    assert.match(indexCss, new RegExp(`\\n\\s{2}${token}:`), token);
  }
});

test("all component radii use the four semantic roles or the pill role", () => {
  for (const [token, value] of [
    ["micro", "4px"],
    ["control", "8px"],
    ["item", "12px"],
    ["panel", "20px"],
    ["pill", "9999px"],
  ]) {
    assert.match(
      indexCss,
      new RegExp(`--radius-${token}: ${value.replace("px", "px")}`),
    );
  }

  const unsupported =
    /rounded-(?:sm|md|lg|xl|2xl|3xl|4xl)\b|rounded-\[(?:calc\(|\d+(?:\.\d+)?px\])|\brounded-full\b/;
  for (const file of componentFiles()) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(
      source,
      unsupported,
      `${file.pathname} uses a radius outside the role scale`,
    );
  }
});

test("skip and welcome navigation use the shared chevron", () => {
  const tour = read("src/components/line/LauncherTour.tsx");
  const skipButton = tour.slice(tour.indexOf('aria-label={t("tour.skip")}'));
  assert.match(
    skipButton,
    /<ChevronRight className="size-4" aria-hidden="true" \/>/,
  );
  assert.doesNotMatch(
    skipButton.slice(0, skipButton.indexOf("</Button>")),
    /<X\b/,
  );
  assert.match(
    read("src/components/line/WelcomeScreen.tsx"),
    /<ChevronRight className="size-7"/,
  );
  const icons = read("src/components/ui/icons.tsx");
  assert.match(icons, /<path d="m9 18 6-6-6-6" \/>/);
  assert.match(icons, /<path d="m15 18-6-6 6-6" \/>/);
});

test("surfaces use flat fills while keyboard focus and invalid states stay visible", () => {
  assert.match(indexCss, /border-color:\s*transparent !important/);
  assert.match(indexCss, /box-shadow:\s*none !important/);
  assert.match(
    indexCss,
    /:focus-visible\s*\{\s*outline: 2px solid var\(--ring\) !important/,
  );
  assert.match(
    indexCss,
    /\[aria-invalid="true"\]\):not\(:focus-visible\)\s*\{\s*outline: 2px solid var\(--destructive\)/,
  );
  assert.match(indexCss, /background-color:\s*var\(--fill-subtle\) !important/);
});

test("settings use an inset page surface and Liner-style grouped control surfaces", () => {
  const settings = read("src/components/line/SettingsScreen.tsx");
  assert.match(settings, /data-settings-dialog/);
  assert.match(
    settings,
    /bg-card m-2[\s\S]{0,160}rounded-\[var\(--radius-item\)\]/,
  );
  assert.match(settings, /data-settings-section-body/);
  assert.match(
    settings,
    /bg-fill-subtle[\s\S]{0,120}rounded-\[var\(--radius-item\)\]/,
  );
  assert.doesNotMatch(settings, /border-(?:b|t|l|r)\b/);
  assert.equal(
    (settings.match(/\{t\("settings\.subtitle"\)\}/g) ?? []).length,
    1,
  );
});

test("single-select settings sections do not add a second card surface", () => {
  const settings = read("src/components/line/SettingsScreen.tsx");
  assert.match(settings, /surface === "grouped" &&[\s\S]*?bg-fill-subtle/);

  for (const title of [
    'title={t("settings.downloadLimit")}',
    'title={t("settings.lang")}',
  ]) {
    const start = settings.indexOf(title);
    assert.ok(start >= 0, `${title} section exists`);
    const section = settings.slice(
      start,
      settings.indexOf("</Section>", start),
    );
    assert.match(section, /surface="none"/);
    assert.match(section, /<Select[\s\S]*?<\/Select>/);
    assert.doesNotMatch(
      section,
      /bg-fill-subtle|rounded-\[var\(--radius-item\)\]/,
    );
  }

  const cacheStart = settings.indexOf('title={t("settings.cache")}');
  assert.ok(cacheStart >= 0, "cache action section exists");
  const cacheSection = settings.slice(
    cacheStart,
    settings.indexOf("</Section>", cacheStart),
  );
  assert.match(cacheSection, /surface="none"/);
  assert.match(cacheSection, /<Button[\s\S]*?settings\.cacheClear/);
  assert.doesNotMatch(
    cacheSection,
    /bg-fill-subtle|rounded-\[var\(--radius-item\)\]/,
  );

  const language = settings.slice(
    settings.indexOf('title={t("settings.lang")}'),
    settings.indexOf('data-settings-panel="java"'),
  );
  assert.doesNotMatch(language, /<div className="flex flex-col gap-2">/);
});

test("ServerActionPanel is the dock: one status, one progress, one button", () => {
  const panel = read("src/components/line/ServerActionPanel.tsx");
  // Requirements from the brief, asserted so a refactor cannot drop them.
  for (const piece of [
    "server.name",
    'role="status"',
    't("detail.installing")',
    't("detail.play")',
  ]) {
    assert.ok(panel.includes(piece), `missing ${piece}`);
  }
  // Кнопка — единственный индикатор: её заливка растёт, подпись остаётся
  // действием. Роль прогресса живёт внутри той же кнопки, чтобы скринридер
  // получал число, а на экране не появлялось второй полосы.
  const primary = read("src/components/line/ServerDock.tsx");
  for (const piece of [
    'role="progressbar"',
    "aria-valuenow",
    "aria-valuemin",
  ]) {
    assert.ok(primary.includes(piece), `missing ${piece} in ServerDockPrimary`);
  }
  assert.match(panel, /<ServerDockPrimary[\s\S]{0,600}progress=\{/);
  assert.match(panel, /progressLabel=/);
  // The launch stage asks for the sweep, the install stage asks for the fill.
  // Both are pinned: merging them back into one "hold a third" branch is the
  // regression this pair exists to catch.
  assert.match(panel, /indeterminate=\{!installing && phase === "starting"\}/);
  const primarySource = read("src/components/line/ServerDock.tsx");
  assert.match(primarySource, /busy && !indeterminate &&/);
  assert.match(primarySource, /busy && indeterminate &&/);
  assert.match(primarySource, /className="dock-sweep /);
  // The sweep must actually travel; a static third was the rejected version.
  assert.match(read("src/index.css"), /@keyframes line-dock-sweep/);
  const css = read("src/index.css");
  assert.match(css, /animation: line-dock-sweep 1\.4s linear infinite/);
  assert.match(css, /transform: translateX\(300%\)/);
  assert.match(
    css,
    /@media \(prefers-reduced-motion: no-preference\) \{\s*\.dock-sweep \{\s*animation:/,
  );
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.dock-sweep \{\s*display: none;/,
  );
  // Ни отдельного прогресса, ни имени файла: стадия — из словаря.
  assert.doesNotMatch(panel, /<ActionProgress/);
  assert.doesNotMatch(panel, /progress\.label/);
  assert.doesNotMatch(panel, /progress\.file/);
  const dock = read("src/components/line/ServerDock.tsx");
  const minecraft = read("src/components/line/MinecraftPanel.tsx");
  // Both launch modes use the same named region and primary action styling.
  for (const mode of [panel, minecraft]) {
    assert.match(mode, /<ServerDock name=\{server\.name\}>/);
    assert.match(mode, /<ServerDockPrimary/);
  }
  assert.match(dock, /role="progressbar"/);
  assert.match(dock, /aria-valuenow/);
  assert.match(dock, /data-line-surface="dock"/);
  assert.match(dock, /role="region"/);
  assert.match(dock, /aria-labelledby="server-action-title"/);
  assert.match(dock, /h-11 w-full/);
  assert.match(dock, /useReducedMotion\(\)/);
  // The fill grows from the *left edge*, the way tryliner's mini player does
  // it: a full-size layer anchored with `transform-origin: left` and scaled on
  // X (`MiniPlayer.tsx`: `origin-left` + `scaleX(progress)`). An element that
  // appears from the middle — a bar with a centred width, or a scale with the
  // default `origin-center` — is the mistake this asserts against.
  assert.match(dock, /origin-left/);
  assert.match(dock, /scaleX\(/, "the fill must be scaled from its left edge");
  assert.doesNotMatch(
    dock,
    /\{ width: `\$\{clamped\}%` \}/,
    "width-from-the-left was replaced by an origin-left scale",
  );
  assert.match(dock, /ease: \[0\.22, 1, 0\.36, 1\]/);
  // No music-player leftovers: no seek/volume, no canvas visualiser, no
  // window chrome. Electron-era controls are exactly what is being removed.
  for (const banned of [
    /volume/i,
    /seek/i,
    /audio/i,
    /canvas/i,
    /drag-region/i,
    /frame:/i,
  ]) {
    assert.doesNotMatch(panel, banned);
  }
  // Motion primitives must come from the lazy bundle, like the rest of the app.
  assert.doesNotMatch(panel, /from "framer-motion".*\bmotion\b/);
  assert.match(panel, /import \{[^}]*\bm\b[^}]*\} from "framer-motion"/);
});

test("a minecraft-mode server swaps the dock, never renders two of them", () => {
  const detail = read("src/components/line/ServerDetail.tsx");
  // Minecraft and ZIP modes use mutually exclusive panels in the same dock.
  assert.doesNotMatch(detail, /theme === /);
  assert.doesNotMatch(detail, /LegacyDetail/);
  assert.match(detail, /\{isMinecraft \? \(/);
  assert.equal((detail.match(/<MinecraftPanel\b/g) ?? []).length, 1);
  assert.match(detail, /function phaseOf\(/);
  for (const phase of [
    '"needs-install"',
    '"needs-update"',
    '"installing"',
    '"starting"',
    '"running"',
    '"failed"',
  ]) {
    assert.ok(detail.includes(phase), `missing phase ${phase}`);
  }
});

test("the catalogue says which server needs an update or a download", () => {
  const card = read("src/components/line/ServerCard.tsx");
  const list = read("src/components/line/ServerList.tsx");
  // A status badge is generic text, so the card does not hardcode the states.
  assert.match(card, /statusLabel\?: string/);
  assert.match(card, /statusLabel/);
  assert.match(card, /hasPack\?: boolean/);
  // The chip row is gone: one quiet meta line, and the pack is a word rather
  // than a third boxed badge.
  assert.match(card, /pack\.json/);
  assert.doesNotMatch(
    card,
    /ZIP \+ pack/,
    "the card must not carry a chip row",
  );
  assert.match(list, /hasPack=\{Boolean\(server\.pack_manifest_url\)\}/);
  assert.match(list, /statusFor\?\.\(server\)/);
});

test("the game subscription outlives the detail screen", () => {
  const launcher = read("src/components/line/LineLauncher.tsx");
  // The rail must learn that a running game exited while another section is
  // open, so the effect cannot depend on `screen`.
  const effect = launcher.slice(
    launcher.indexOf("if (!selected) return;"),
    launcher.indexOf("}, [selected]);"),
  );
  assert.ok(effect.length > 0, "the game-status effect is gone");
  assert.match(effect, /lineApi\s*\.onGame\(selected\.id/);
  // The dependency list is part of the contract, not an implementation detail:
  // re-subscribing on navigation would drop events the rail needs.
  assert.match(
    launcher.slice(0, launcher.indexOf("}, [selected]);") + 16),
    /\}, \[selected\]\);/,
  );
  assert.doesNotMatch(effect, /screen !== "detail"/);
});

test("the login screen is one panel, not nested cards", () => {
  const bar = read("src/components/line/TitleBar.tsx");
  const account = read("src/components/line/SignInScreen.tsx");
  const form = read("src/components/line/AuthForm.tsx");

  // The title bar carries the mark and the product name and nothing to the
  // right of them: the design switch used to live there and no longer exists.
  assert.doesNotMatch(bar, /trailing/);

  // The fields are the same in both modes, so switching between them must not
  // remount the stack: it used to fade the whole form out and back in.
  // The form wrapper has no `key={mode}` on it, so the inputs keep their DOM
  // node (and the caret) across the switch.
  assert.doesNotMatch(form, /<m\.div\s+key=\{mode\}/);
  assert.doesNotMatch(form, /mode="wait">\s*<m\.div\s+key=\{mode\}/);
  // Only the strings that actually differ animate, and only their opacity.
  assert.match(form, /mode === "register"/);

  // The login card must use the same surface as the dock, not the old bg-card
  // (which is transparent in the new theme and looked like nothing changed).
  // The attribute itself, not the comment that names it.
  assert.match(account, /data-line-surface/);
  assert.doesNotMatch(account, /bg-card(?!\/)/);
  // And no decorative wash over the card: a gradient tint on top of a panel is
  // what made the first screen look dirty at the corners.
  assert.doesNotMatch(account, /bg-gradient-to-br/);

  // Signing in is a page, not a panel inside the launcher: it must not paint
  // its own opaque background (the shell's backdrop shows through) and it must
  // keep the window's own frame, or a frameless window opened here could not be
  // moved or closed.
  assert.doesNotMatch(account, /className="bg-background[^"]*h-dvh/);
  // The logo is fixed in the same compact corner on the gate and launcher;
  // its position must stay aligned with the fixed icon rail.
  assert.match(account, /<TitleBar \/>/);
  assert.match(account, /data-line-signin/);
});

test("the greeting draws itself and ends without waiting for the network", () => {
  const welcome = read("src/components/line/WelcomeScreen.tsx");
  const launcher = read("src/components/line/LineLauncher.tsx");

  // The word is written by one stroke crossing it — not faded in as a block,
  // and not split into per-letter boxes (see the test below for why).
  assert.match(welcome, /const word = "Welcome"/);
  assert.match(welcome, /data-testid="welcome-continue"/);
  assert.match(welcome, /aria-label=\{t\("welcome\.continue"\)\}/);
  assert.match(welcome, /size-12 rounded-\[var\(--radius-pill\)\] p-0/);
  assert.match(
    welcome,
    /<ChevronRight className="size-7" aria-hidden="true" \/>/,
  );
  assert.match(welcome, /flex flex-col items-center gap-8/);
  assert.match(welcome, /DRAW_DURATION/);
  // A fixed-length prologue: the timer is not tied to a fetch or a session.
  assert.match(welcome, /setTimeout\(onDone, total\)/);
  // With reduced motion there is no draw to watch, so the screen needs a floor
  // of its own — it used to last 620ms and flashed past unread.
  assert.match(welcome, /REDUCED_MIN_MS/);
  // `minMs` keeps the greeting readable; it is no longer an artificial wait
  // for the shader, which now starts loading alongside the stroke.
  assert.match(welcome, /Math\.max\(drawMs \+ holdMs, minMs, REDUCED_MIN_MS\)/);
  // No fetch, no session check, no promise: only the timer decides.
  assert.doesNotMatch(welcome, /\bawait\b|\bPromise\b|lineApi\./);

  // It covers everything, and the shell underneath is hidden while it runs —
  // the first frame a player saw used to be "Welcome" over a half-drawn
  // catalogue, because the greeting was transparent.
  assert.match(launcher, /<WelcomeScreen/);
  assert.match(launcher, /!introDone &&/);
  // The shell is hidden during the greeting because it is locked, and the same
  // lock now also covers a signed-out player on any screen — not just the
  // account one, which was the door a failed config fetch walked through.
  assert.match(launcher, /shellLocked && "pointer-events-none opacity-0"/);
  assert.match(launcher, /const shellLocked = signedOut \|\| !introDone/);

  // Reduced motion keeps the screen: it is content, not decoration.
  assert.match(welcome, /useReducedMotion/);

  // The greeting is the word and nothing else. The product name and the
  // hairline under it were a caption on a greeting; both are gone.
  assert.doesNotMatch(welcome, /welcome\.brand/);
  assert.doesNotMatch(welcome, /<m\.p/);
  assert.doesNotMatch(welcome, /h-px/);

  // Written, not faded: a hard-edged mask uncovers the word, which is what
  // makes it read as a pen rather than a dissolve.
  assert.match(welcome, /clipPath: "inset\(-40% 100% -40% -12%\)"/);
  assert.match(welcome, /font-hand/);
  // The handwriting face is a real dependency, not a stack of names that will
  // silently resolve to the system sans on most machines.
  assert.match(read("src/index.css"), /@import "@fontsource\/pacifico"/);
  assert.match(read("src/index.css"), /--font-hand: "Pacifico"/);
});

test("the brand mark in the gallery is the real logo file, not a drawing", () => {
  const renderer = read("scripts/render-screens.mjs");
  // The invented "I" glyph was hand-drawn here while the app rendered the SVG.
  // The renderer now reads the same asset the app ships.
  assert.match(renderer, /branding\/assets\/logo\.svg/);
  assert.match(renderer, /function brandMark\(/);
  for (const site of ["brandMark(ctx, 16, 11, 22)", "brandMark(ctx,"]) {
    assert.ok(renderer.includes(site), `missing mark call: ${site}`);
  }
  // No path data of its own: a second copy is how the two drifted apart. The
  // renderer may only mention the thing it replaced to explain why.
  assert.match(renderer, /BRAND_LOGO/);
  assert.doesNotMatch(renderer, /ctx\.moveTo\(3, 3\)/);
  // The mark itself is whatever the provider shipped — its colour is a branding
  // choice, not a contract, and pinning one here broke the moment the logo was
  // replaced. What must hold is that it is a real SVG with geometry in it.
  const logo = read("branding/assets/logo.svg");
  assert.match(logo, /^\s*<svg[\s>]/i);
  assert.match(logo, /viewBox=/);
  assert.match(logo, /<path[\s>]/i);
  assert.match(logo, /fill="/);
});

test("the launcher casts no shadows", () => {
  // Depth here is the fill ladder and the backdrop blur; a drop shadow over a
  // moving colour field read as grime along the panel edge, and an inset 1px
  // highlight drew a second border inside the real one. Both were removed on
  // purpose, so they must not creep back one component at a time.
  const css = read("src/index.css");
  const surface = css.slice(
    css.indexOf("[data-line-surface] {"),
    css.indexOf("[data-line-surface] {") + 400,
  );
  // Match the declaration, not the comment that explains why it is gone.
  assert.doesNotMatch(surface, /^\s*box-shadow\s*:/m);

  const files = [
    "src/components/line/ConfigUrlInput.tsx",
    "src/components/line/LineLauncher.tsx",
    "src/components/ui/popover.tsx",
    "src/components/ui/select.tsx",
    "src/components/ui/tooltip.tsx",
    "src/components/ui/tabs.tsx",
  ];
  for (const file of files) {
    assert.doesNotMatch(
      read(file),
      /shadow-(?:sm|md|lg|xl|2xl)\b/,
      `${file} still casts a drop shadow`,
    );
  }

  // Focus rings are not shadows-for-look: they are the keyboard affordance and
  // they stay.
  assert.match(css, /box-shadow: 0 0 0 3px color-mix/);
});

test("the greeting word is never split into per-letter boxes", () => {
  const welcome = read("src/components/line/WelcomeScreen.tsx");

  // The first version mapped the letters to spans and put `overflow: hidden`
  // on each one. A connected script is a single stroke: boxing every glyph
  // clipped the ascenders that rise above the line box and cut the joins where
  // one letter overlaps the next, so the word arrived chopped into cells. The
  // mask belongs to the whole word, and there is no per-letter element at all.
  assert.doesNotMatch(welcome, /letters\.map\(/);
  assert.doesNotMatch(welcome, /Array\.from\(word\)/);
  assert.doesNotMatch(welcome, /LETTER_STAGGER/);
  assert.doesNotMatch(
    welcome,
    /overflow-hidden[\s\S]{0,80}data-line-welcome-word/,
  );

  // The glyph box is larger than the em box, so it must not be cropped: no
  // `overflow: hidden` on the word, and the mask reaches well past the glyphs
  // on every side so descenders and the `W`'s swash survive.
  assert.match(welcome, /clipPath: "inset\(-40% 100% -40% -12%\)"/);
  assert.match(welcome, /clipPath: "inset\(-40% -12% -40% -12%\)"/);
  assert.doesNotMatch(welcome, /leading-\[0\.9\]/);
});

test("the account lives in the navigation list, not at the bottom of the rail", () => {
  const nav = read("src/components/line/SideNav.tsx");
  // One place for the account: the nav item that opens its page. The footer
  // carried a second copy of the name and a logout button beside it, which made
  // two ways to the same place and one destructive control always on screen.
  assert.doesNotMatch(
    nav,
    /onLogout/,
    "the rail must not own a logout control",
  );
  assert.doesNotMatch(nav, /LogOut/, "the rail must not draw a logout icon");
  assert.match(nav, /id: "account"/);

  // The shell must not pass them either, or the props come back with the block.
  const shell = read("src/components/line/LineLauncher.tsx");
  const navUse = shell.slice(
    shell.indexOf("<SideNav"),
    shell.indexOf("<SideNav") + 700,
  );
  assert.doesNotMatch(navUse, /onLogout/);
  assert.doesNotMatch(navUse, /username=/);

  // Logging out still has to be possible: it is the profile page's job.
  assert.match(read("src/components/line/ProfileScreen.tsx"), /onLogout/);
});

test("the 3D skin is centred and only moves when the player chooses", () => {
  const viewer = read("src/components/line/SkinViewer3D.tsx");
  // The canvas was appended into an absolutely-positioned host with no layout:
  // a 216px surface in a 288px field, hard against the left edge.
  assert.match(viewer, /absolute inset-0 flex items-center justify-center/);
  assert.match(viewer, /mx-auto|items-center justify-center/);
  assert.match(viewer, /setSize\(width, height\)/);

  // No background turn: rotation is through the viewer's native drag controls.
  // The player can choose a walk, wave or still/manual pose in the profile UI.
  assert.match(viewer, /viewer\.autoRotate = false/);
  assert.match(viewer, /new WalkingAnimation\(\)/);
  assert.match(viewer, /new WaveAnimation\("right"\)/);
  assert.match(viewer, /pose === "manual"/);
  assert.doesNotMatch(viewer, /function startSpin|autoRotate = true/);
});

test("signing out does not flash a connection error before the gate", () => {
  const launcher = read("src/components/line/LineLauncher.tsx");

  // Measured defect: for five frames at full opacity, the panel behind the
  // gate read "Нет соединения" with a retry button. Two independent causes,
  // both fixed here.
  //
  // One: the account branch of the shell was wired to the same screens as a
  // failed fetch, so a launcher with no session drew a connection error. It
  // survives only for a template that has no provider to connect to — the one
  // state the gate cannot cover.
  // The account branch used to render the connecting screen unconditionally,
  // so a signed-out launcher drew "Нет соединения" with a retry button. Only a
  // template with no provider may render it now. Asserted against the source
  // between two stable markers rather than by column, so Prettier's wrapping
  // cannot break the test.
  // The branch spans two lines in the source (Prettier wraps the condition), so
  // the slice is anchored on its comment and on the next branch's start.
  const branchStart = launcher.indexOf(
    "// Not unreachable, and it used to be wrong",
  );
  const branch = launcher.slice(
    branchStart,
    launcher.indexOf("!snapshot &&", branchStart),
  );
  assert.match(
    branch,
    /mode === "unconfigured" \?/,
    "the signed-out shell must not draw a connection error",
  );
  assert.doesNotMatch(
    branch,
    /loading=\{loading\}/,
    "a signed-out shell must not render a live loading state",
  );
  assert.match(
    branch,
    /loading=\{false\}/,
    "and it must not claim to be connecting while it waits for nothing",
  );

  // Two: `account` is what raises the gate, so a signed-out launcher keeps that
  // name — the flash came from what the branch *drew*, not from the name.
  assert.match(launcher, /setScreen\(current \? "servers" : "account"\)/);

  // And the failure banner is not shown to a shell with no session: the player
  // is already signed out, and the gate is covering it.
  assert.match(
    launcher,
    /!\(section === "servers" && screen === "config"\) &&\n\s+session &&/,
  );
});

test("the page cannot shift sideways when a screen starts overflowing", () => {
  // Measured defect: the page pane scrolled its own content, so a screen taller
  // than the pane (settings) and one shorter than it (server catalogue) had
  // different content widths — the whole column stepped 6px sideways every time
  // the player moved between them, because the scrollbar gutter only existed
  // while a scrollbar did.
  //
  // The fix has two halves and both are needed: the gutter is reserved on every
  // scrolling shell pane, and the thumb is not drawn at rest, so reserving it
  // costs nothing visually.
  const css = read("src/index.css");
  assert.match(
    css,
    /\[data-line-surface="main"\]\s*\{[\s\S]*?scrollbar-gutter:\s*stable;/,
    "the main page must reserve its scrollbar gutter",
  );
  assert.match(
    css,
    /\[data-line-surface="sidebar"\]\s*\{[\s\S]*?scrollbar-gutter:\s*stable;/,
    "the sidebar must reserve its scrollbar gutter",
  );

  // Rest state: the pill is invisible. Without this the reserved gutter would
  // paint a thumb on every screen, including the ones that do not scroll.
  const thumbRule = /::-webkit-scrollbar-thumb\s*\{([\s\S]*?)\n  \}/.exec(css);
  assert.ok(thumbRule, "the thumb rule must exist");
  assert.match(
    thumbRule[1],
    /background-color:\s*transparent;/,
    "the thumb must be invisible at rest",
  );
  // ...and it comes back on interaction, or a long page has no visible affordance.
  assert.match(css, /:hover::-webkit-scrollbar-thumb\s*\{/);
  assert.match(css, /:focus-within::-webkit-scrollbar-thumb\s*\{/);

  // The sign-in gate is a screen of its own and needs the same reservation.
  assert.match(
    read("src/components/line/SignInScreen.tsx"),
    /scrollbarGutter:\s*"stable"/,
  );
});

test("the server directory uses oversized cards in a vertically scrollable grid", () => {
  const list = read("src/components/line/ServerList.tsx");
  const card = read("src/components/line/ServerCard.tsx");
  const icons = read("src/components/ui/icons.tsx");
  assert.match(icons, /@solar-icons\/react\/bold\//);
  assert.doesNotMatch(icons, /@solar-icons\/react\/linear\//);
  assert.match(list, /grid-cols-1[\s\S]*?xl:grid-cols-4/);
  assert.match(list, /overflow-y-auto/);
  assert.match(card, /min-h-\[17rem\]/);
  assert.match(card, /h-36 w-full/);
  assert.doesNotMatch(
    list,
    /ServerCatalogRail|data-section-id|data-server-drag/,
  );
});

test("the skin placeholder cannot stretch the card around it", () => {
  // The bug: a paragraph saying «Не удалось показать текстуру» lived inside a
  // 32×64 box on the wardrobe page. Text does not shrink to fit, so it pushed
  // the grid row wide, clipped the skin name and shoved the row below onto it.
  // The placeholder is now a positioned marker with no intrinsic text width.
  const preview = read("src/components/line/SkinPreview.tsx");
  assert.doesNotMatch(
    preview,
    /<p[^>]*>\s*\{[^}]*previewFailed/,
    "the placeholder must not be a <p> — that is what broke the card layout",
  );
  assert.match(
    preview,
    /absolute inset-0/,
    "the placeholder must be positioned so it cannot size the box",
  );
  assert.match(
    preview,
    /role="img"/,
    "the placeholder is a picture, so it must expose that to screen readers",
  );
  // The mark covers two cases — a texture that failed to decode and a slot
  // with no texture at all — so the label is a ternary over both keys.
  assert.match(
    preview,
    /aria-label=\{failed \? t\("skin\.previewFailed"\) : t\("skin\.none"\)\}/,
    "the placeholder must keep its accessible label for both states",
  );
});

test("the rail does not repeat the provider name", () => {
  // «Вот эту надпись ещё надо убрать, она там только мешает» — the small
  // provider label under the logo in the sidebar. It is not hidden by CSS: the
  // label is gone from the component and the prop with it, so no page can bring
  // it back without failing here. The name still has its proper homes — the
  // page title on the catalogue and the window title — so nothing is lost.
  const nav = read("src/components/line/SideNav.tsx");
  assert.doesNotMatch(
    nav,
    /providerName/,
    "the rail must not take a provider name at all — it only had it for the label",
  );
  assert.doesNotMatch(
    nav,
    /title=\{providerName\}/,
    "the rail must not render the provider name as a tooltip either",
  );
});

test("the split Play action keeps both halves on one tonal color", () => {
  const panel = read("src/components/line/ServerActionPanel.tsx");
  const dock = read("src/components/line/ServerDock.tsx");
  const summary = panel.slice(
    panel.indexOf("<summary"),
    panel.indexOf("</summary>"),
  );
  assert.match(
    summary,
    /bg-primary text-primary-foreground hover:bg-primary\/85/,
  );
  assert.match(
    summary,
    /active\s*\?\s*"bg-fill-strong text-foreground hover:bg-fill-strong\/80"\s*:\s*"bg-primary text-primary-foreground hover:bg-primary\/85"/,
  );
  assert.match(
    dock,
    /active\s*\?\s*"bg-fill-strong text-foreground hover:bg-fill-strong\/80"\s*:\s*"bg-primary text-primary-foreground hover:bg-primary\/85"/,
  );
  assert.match(panel, /active \? "bg-fill-strong" : "bg-primary"/);
});

test("the application uses flat tonal fills without decorative elevation", () => {
  assert.match(indexCss, /border-color:\s*transparent !important/);
  assert.match(indexCss, /box-shadow:\s*none !important/);
  assert.match(indexCss, /background-color:\s*var\(--fill-subtle\) !important/);
  assert.match(
    indexCss,
    /:focus-visible\s*\{\s*outline: 2px solid var\(--ring\) !important/,
  );
  const button = read("src/components/ui/button.tsx");
  assert.match(button, /outline:\s*"bg-fill-subtle hover:bg-fill-hover/);
  assert.doesNotMatch(button, /outline:\s*"border-/);
});

test("settings category changes animate like a short, reduced-motion-safe page transition", () => {
  const settings = read("src/components/line/SettingsScreen.tsx");
  assert.match(
    settings,
    /import \{ AnimatePresence, m, useReducedMotion \} from "framer-motion"/,
  );
  assert.match(settings, /<AnimatePresence mode="wait" initial=\{false\}>/);
  assert.match(settings, /<m\.div\s+key=\{activeGroup\}/);
  assert.match(
    settings,
    /initial=\{reducedMotion \? false : \{\s*opacity: 0,\s*x: 12\s*\}\}/,
  );
  assert.match(
    settings,
    /exit=\{reducedMotion \? undefined : \{\s*opacity: 0,\s*x: -12\s*\}\}/,
  );
  assert.match(settings, /duration: reducedMotion \? 0 : 0\.2/);
});
