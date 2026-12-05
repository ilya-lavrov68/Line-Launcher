// Browser-level regression for the flat, oversized server-card catalogue.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { browserHelp, findBrowser } from "./lib/find-browser.mjs";

const base = process.env.BASE_URL || "http://127.0.0.1:5173";
const browserPath = findBrowser();
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    ...(browserPath ? { executablePath: browserPath.path } : {}),
  });
} catch (error) {
  console.error(`${error.message}\n${browserHelp()}`);
  process.exit(2);
}
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${base}/tests/ui/server-catalog/`);
  const cards = page.locator("[data-line-card]");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 12);
  assert.equal(
    await page.locator("[data-section-id], [data-server-drag]").count(),
    0,
  );
  const grid = page.locator('[role="list"]');
  const metrics = await grid.evaluate((node) => {
    const style = getComputedStyle(node);
    const card = node
      .querySelector("[data-line-card]")
      ?.getBoundingClientRect();
    return {
      columns: style.gridTemplateColumns.split(" ").length,
      scrollable: node.scrollHeight > node.clientHeight,
      cardWidth: card?.width,
      gridWidth: node.clientWidth,
    };
  });
  assert.equal(
    metrics.columns,
    4,
    "desktop catalogue should use four large columns",
  );
  assert.equal(
    metrics.scrollable,
    true,
    "extra cards should scroll vertically in the grid",
  );
  assert.ok(
    metrics.cardWidth &&
      metrics.gridWidth &&
      metrics.cardWidth > metrics.gridWidth / 5,
  );
  await cards.first().click();

  await page.setViewportSize({ width: 640, height: 900 });
  const mobileColumns = await grid.evaluate(
    (node) => getComputedStyle(node).gridTemplateColumns.split(" ").length,
  );
  assert.equal(
    mobileColumns,
    2,
    "narrow catalogue should remain a usable two-column grid",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Server catalogue: four-column large cards, flat layout, vertical overflow and responsive columns passed.",
  );
} finally {
  await browser.close();
}
