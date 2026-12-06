import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  resolveHomeAnnouncement,
  serverById,
} from "../src/lib/line/home-dashboard.ts";
import type { LineHomeAnnouncement, LineServer } from "../src/types/line.ts";

const announcement: LineHomeAnnouncement = {
  translations: {
    en: { title: "Project news", body: "A new season begins soon." },
    de: { body: "Eine neue Saison beginnt bald." },
  },
  expires_at: "2027-06-01T12:00:00Z",
};

test("dashboard announcements follow UI language, then English, then first available", () => {
  assert.equal(
    resolveHomeAnnouncement(announcement, "de", Date.parse("2027-01-01Z"))
      ?.body,
    "Eine neue Saison beginnt bald.",
  );
  assert.equal(
    resolveHomeAnnouncement(announcement, "fr", Date.parse("2027-01-01Z"))
      ?.title,
    "Project news",
  );
  const noEnglish: LineHomeAnnouncement = {
    translations: { de: { body: "Deutsch" }, ru: { body: "Русский" } },
  };
  assert.equal(
    resolveHomeAnnouncement(noEnglish, "fr")?.body,
    "Русский",
    "first available locale follows the canonical ru/en/de/fr order",
  );
});

test("expired or invalid announcements are hidden", () => {
  assert.equal(
    resolveHomeAnnouncement(
      announcement,
      "en",
      Date.parse("2027-06-01T12:00:00Z"),
    ),
    null,
  );
  assert.equal(
    resolveHomeAnnouncement(
      { translations: { en: { body: "Text" } }, expires_at: "not-a-date" },
      "en",
    ),
    null,
  );
});

test("the dashboard gives one shortcut full width and pairs two equal shortcuts", () => {
  const source = readFileSync("src/components/line/HomeScreen.tsx", "utf8");
  assert.match(source, /shortcuts\.size > 1 && "lg:grid-cols-2"/);
});

test("dashboard server shortcuts only resolve ids in the provider's current list", () => {
  const server = { id: "survival", name: "Survival" } as LineServer;
  assert.equal(serverById([server], "survival"), server);
  assert.equal(serverById([server], "removed-server"), null);
  assert.equal(serverById([server], null), null);
});

test("a removed recent server remains a local warning, never an automatic replacement", () => {
  const launcher = readFileSync("src/components/line/LineLauncher.tsx", "utf8");
  const home = readFileSync("src/components/line/HomeScreen.tsx", "utf8");
  assert.match(
    launcher,
    /setRecentServerUnavailable\(Boolean\(rememberedId && !rememberedExists\)\)/,
  );
  assert.doesNotMatch(launcher, /localStorage\.removeItem/);
  assert.match(home, /recentServerUnavailable &&/);
  assert.match(home, /serverById\(servers, recentServerId\)/);
  assert.match(home, /home\.staleSelection/);
});
