import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(path, "utf8");

test("server catalogue keeps the wide card grid and adds compact list-detail rows", () => {
  const list = read("src/components/line/ServerList.tsx");
  const card = read("src/components/line/ServerCard.tsx");
  assert.match(
    list,
    /role="list"[\s\S]*?aria-label=\{t\("catalog\.servers"\)\}/,
  );
  assert.match(
    list,
    /grid-cols-1[\s\S]*?sm:grid-cols-2[\s\S]*?lg:grid-cols-3[\s\S]*?xl:grid-cols-4/,
  );
  assert.match(
    list,
    /layout === "list-detail"[\s\S]*?"server-detail-server-rows"/,
  );
  assert.match(
    list,
    /"max-h-\[min\(68vh,780px\)\] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"/,
  );
  assert.match(list, /overflow-y-auto/);
  assert.match(list, /data-line-server-row/);
  assert.match(list, /servers\.empty/);
  assert.match(list, /visibleServers\.map\(\(server\) =>/);
  assert.doesNotMatch(
    list,
    /groupServers|data-section-id|data-server-drag|AddSectionButton|ServerCatalogRail/,
  );
  assert.match(card, /min-h-\[17rem\]/);
  assert.match(card, /h-36 w-full/);
  assert.match(card, /aria-label=\{t\("servers\.open", \{ name \}\)\}/);
  assert.doesNotMatch(card, /min-h-\[6\.5rem\]/);
});

test("legacy catalog view settings load harmlessly and are dropped on the next save", () => {
  const rust = read("src-tauri/src/line/settings.rs");
  const types = read("src/types/line.ts");
  const launcher = read("src/components/line/LineLauncher.tsx");

  assert.match(
    rust,
    /legacy_catalog_view_settings_are_ignored_and_removed_on_save/,
  );
  assert.doesNotMatch(rust, /pub catalog_view:/);
  assert.doesNotMatch(types, /CatalogView|catalogView/);
  assert.doesNotMatch(launcher, /changeCatalogView|catalogView/);
});

test("server instance paths remain isolated on disk", () => {
  const storage = read("src-tauri/src/line/storage.rs");
  assert.match(storage, /root\.join\("instances"\)\.join\(id\)/);
  assert.match(storage, /pub fn server_dir\(root: &Path, id: &str\)/);
});

test("demo and screenshot banners share authored abstract graphic artwork", () => {
  const artwork = read("scripts/lib/demo-art.mjs");
  const screenshots = read("scripts/screenshots.mjs");
  const provider = read("examples/provider/build-pack.mjs");

  assert.match(artwork, /pattern id="grid"/);
  assert.match(artwork, /pattern id="grain"/);
  assert.match(artwork, /survival:[\s\S]*?skyblock:[\s\S]*?creative:/);
  assert.doesNotMatch(artwork, /linearGradient|<image\b|<text\b|<tspan\b/);
  assert.match(screenshots, /demoBannerDataUrl/);
  assert.match(screenshots, /demoIconDataUrl/);
  assert.match(provider, /demoBannerSvg/);
  assert.match(provider, /demoIconSvg/);
});
