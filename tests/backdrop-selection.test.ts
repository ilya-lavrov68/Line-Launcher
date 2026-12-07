import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (file: string) =>
  readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the launcher uses neutral dark surfaces and no selectable backdrop", () => {
  const css = read("src/index.css");
  const launcher = read("src/components/line/LineLauncher.tsx");
  const settings = read("src/components/line/SettingsScreen.tsx");
  const setup = read("src/components/line/FirstRunSetup.tsx");
  const types = read("src/types/line.ts");
  assert.match(css, /--background: #000000/);
  assert.match(css, /--panel-surface: #0a0a0a/i);
  assert.match(css, /--panel-surface-strong: #141414/i);
  assert.match(css, /--card: #0a0a0a/i);
  assert.match(css, /--popover: #141414/i);
  assert.match(css, /--border: rgba\(255, 255, 255, 0\.12\)/);
  assert.match(css, /--fill-subtle: rgba\(255, 255, 255, 0\.04\)/);
  assert.match(css, /--destructive: #ff4d4d/i);
  assert.match(css, /--line-update: #ffde9e/i);
  assert.doesNotMatch(
    launcher + settings + setup + types,
    /AnimatedBackdrop|BackdropPicker|backdropMotion|workspace\?:|backdrop\?:/,
  );
  assert.doesNotMatch(css, /data-line-workspace|line-haze-drift/);
});

test("legacy appearance settings are ignored without losing other settings", () => {
  const rust = read("src-tauri/src/line/settings.rs");
  assert.match(rust, /legacy_appearance_settings_are_ignored/);
  assert.doesNotMatch(
    rust,
    /pub backdrop:|pub workspace:|pub backdrop_motion:/,
  );
});
