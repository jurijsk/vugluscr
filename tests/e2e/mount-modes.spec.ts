import { expect, test } from "@playwright/test";

/* The two ways a Scrollbar can be mounted, against the test rig — which runs
 * both at once: the page itself scrolls (`.page-copy`, no `scrollContainer`)
 * while an inner panel scrolls independently (`#panel`).
 *
 * Page mode pins the rail to the viewport with `position: fixed`; embedded mode
 * pins it to its container with `position: absolute` and the `is_embedded`
 * modifier. Getting these confused is the regression that makes an overlay
 * scroll away with the content it is supposed to be describing. */

const pageRail = ".vugluscr:not(.is_embedded)";
const embeddedRail = ".vugluscr.is_embedded";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector(`${pageRail} .track canvas`);
});

test("mounts one rail per scroll source, each in its own mode", async ({ page }) => {
  await expect(page.locator(".vugluscr")).toHaveCount(2);
  await expect(page.locator(pageRail)).toHaveCount(1);
  await expect(page.locator(embeddedRail)).toHaveCount(1);
});

test("page mode pins the rail to the viewport and marks <html>", async ({ page }) => {
  const position = await page.evaluate(
    (selector) => getComputedStyle(document.querySelector(`${selector} .scrollbar`)!).position,
    pageRail,
  );
  expect(position).toBe("fixed");
  await expect(page.locator("html")).toHaveClass(/vugluscr_active/);
});

test("the page rail stays pinned while the window scrolls", async ({ page }) => {
  const scrollbar = page.locator(`${pageRail} .scrollbar`);
  const before = (await scrollbar.boundingBox())?.y ?? -1;

  await page.evaluate(() => window.scrollTo(0, 600));
  await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

  const after = (await scrollbar.boundingBox())?.y ?? -2;
  expect(Math.abs(after - before)).toBeLessThan(1);
});

test("embedded mode pins the rail to its container and marks the scroller", async ({ page }) => {
  const position = await page.evaluate(
    (selector) => getComputedStyle(document.querySelector(`${selector} .scrollbar`)!).position,
    embeddedRail,
  );
  expect(position).toBe("absolute");
  await expect(page.locator("#panel")).toHaveClass(/vugluscr_embedded/);
});

test("the embedded rail does not scroll away with its content", async ({ page }) => {
  const scrollbar = page.locator(`${embeddedRail} .scrollbar`);
  const before = (await scrollbar.boundingBox())?.y ?? -1;

  await page.evaluate(() => document.getElementById("panel")!.scrollTo(0, 800));
  await expect
    .poll(async () => page.evaluate(() => document.getElementById("panel")!.scrollTop))
    .toBeGreaterThan(0);

  const after = (await scrollbar.boundingBox())?.y ?? -2;
  expect(Math.abs(after - before)).toBeLessThan(1);
});
