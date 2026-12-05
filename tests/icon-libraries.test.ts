import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

test("the shared interface icon exports use tree-shaken Solar Bold icons", () => {
  const packageJson = JSON.parse(read("package.json")) as {
    dependencies: Record<string, string>;
  };
  assert.ok(packageJson.dependencies["@solar-icons/react"]);
  assert.ok(packageJson.dependencies["@mingcute/react"]);
  assert.equal(packageJson.dependencies["lucide-react"], undefined);

  const icons = read("src/components/ui/icons.tsx");
  assert.match(icons, /@solar-icons\/react\/bold\//);
  assert.match(icons, /Icon as LineIcon/);
  assert.doesNotMatch(icons, /lucide-react/);

  const socialIcons = read("src/components/ui/social-icons.tsx");
  assert.match(socialIcons, /@mingcute\/react\/core-filled\/telegram/);
  assert.match(socialIcons, /color="currentColor"/);
  assert.match(socialIcons, /data-secondary-color="transparent"/);
});
