import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

test("all dialog backdrops transition opacity and blur briefly with reduced motion", () => {
  const dialog = read("src/components/ui/dialog.tsx");
  assert.match(dialog, /duration-180/);
  assert.match(dialog, /transition-\[opacity,backdrop-filter\]/);
  assert.match(dialog, /motion-reduce:duration-0/);
  const profile = read("src/components/line/ProfileScreen.tsx");
  assert.match(profile, /AlertDialogPrimitive\.Backdrop[\s\S]*?duration-180/);
  assert.match(profile, /transition-\[opacity,backdrop-filter\]/);
});

test("navbar and header tooltips are concise, above the cursor, and keyboard available", () => {
  const tooltip = read("src/components/ui/tooltip.tsx");
  assert.match(tooltip, /trackCursorAxis="both"/);
  assert.match(tooltip, /TooltipPrimitive\.Arrow/);
  assert.match(tooltip, /data-\[side=top\]:rotate-180/);
  const nav = read("src/components/line/SideNav.tsx");
  assert.match(nav, /side="top"/);
  assert.match(nav, /tooltip\(item\.label\)/);
  assert.doesNotMatch(nav, /tooltip\(item\.icon/);
  assert.match(nav, /aria-label=\{item\.label\}/);
  const titleBar = read("src/components/line/TitleBar.tsx");
  assert.match(titleBar, /TooltipContent side="top"/);
  assert.match(titleBar, /aria-label=\{t\("guidebook\.replay"\)\}/);
});

test("server detail sidebar excludes its selected server and keeps compact scroll rows", () => {
  const list = read("src/components/line/ServerList.tsx");
  assert.match(list, /selectedServerId\?: string/);
  assert.match(list, /server\.id !== selectedServerId/);
  assert.match(list, /overflow-y-auto overscroll-contain/);
  assert.match(list, /grid min-h-0 grid-cols-1 gap-2/);
  const launcher = read("src/components/line/LineLauncher.tsx");
  assert.match(
    launcher,
    /layout="list-detail"\s+selectedServerId=\{selected\?\.id\}/,
  );
  const css = read("src/index.css");
  assert.match(
    css,
    /\.server-detail-server-rows \{\s*flex: 1;\s*align-content: start;\s*gap: 0\.5rem;/,
  );
});

test("guidebook copy has a bounded scroll viewport and a localized text blur fade", () => {
  const tour = read("src/components/line/LauncherTour.tsx");
  assert.match(
    tour,
    /guidebook-copy-viewport[\s\S]*?self-stretch overflow-hidden/,
  );
  assert.match(
    tour,
    /data-testid="launcher-tour-copy"[\s\S]*?h-full min-h-0 overflow-y-auto/,
  );
  assert.match(tour, /data-testid="launcher-tour-copy-fade"/);
  assert.match(tour, /backdrop-blur-\[3px\]/);
  assert.doesNotMatch(tour, /mask-image/);
  assert.match(tour, /grid-rows-\[auto_minmax\(0,1fr\)_auto\]/);
});

test("about metadata uses aligned label and value columns under centered branding", () => {
  const about = read("src/components/line/AboutDialog.tsx");
  assert.match(about, /items-center gap-3 px-6/);
  assert.match(about, /grid-cols-\[max-content_minmax\(0,1fr\)\]/);
  assert.match(about, /data-testid="about-metadata"/);
  assert.match(about, /data-about-label/);
  assert.match(about, /data-about-value/);
  assert.match(about, /data-testid="about-publisher"/);
  assert.match(about, /whitespace-nowrap/);
  assert.match(about, /text-right text-\[11px\]/);
  assert.match(about, /col-span-2 text-left/);
  assert.match(about, /Attribution/);
  assert.match(about, /about\.iconLicense/);
});
