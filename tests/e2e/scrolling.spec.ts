import { expect, test } from "@playwright/test";

/* Driving the scroll position from the rail, in both directions: the rail
 * follows a native scroll, and a click or drag on the track moves the scroller.
 *
 * The click case is the reason this library exists rather than a styled native
 * scrollbar — clicking a native track pages by one viewport, while clicking
 * here jumps straight to the clicked position. */

const pageRail = ".vugluscr:not(.is_embedded)";
const embeddedRail = ".vugluscr.is_embedded";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector(`${pageRail} .track canvas`);
});

test("clicking the page rail's track jumps the window to that position", async ({ page }) => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => page.evaluate(() => window.scrollY)).toBe(0);

  const track = page.locator(`${pageRail} .track`);
  const box = (await track.boundingBox())!;
  await track.click({ position: { x: box.width / 2, y: box.height * 0.6 } });

  await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});

test("clicking the embedded rail's track scrolls only its own scroller", async ({ page }) => {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    document.getElementById("panel")!.scrollTo(0, 0);
  });

  const track = page.locator(`${embeddedRail} .track`);
  const box = (await track.boundingBox())!;
  await track.click({ position: { x: box.width / 2, y: box.height * 0.6 } });

  await expect
    .poll(async () => page.evaluate(() => document.getElementById("panel")!.scrollTop))
    .toBeGreaterThan(200);
  // The page must not have moved with it — one rail drives one scroller.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("dragging the thumb scrolls, and releasing leaves it where it was dropped", async ({
  page,
}) => {
  await page.evaluate(() => window.scrollTo(0, 0));

  const thumb = page.locator(`${pageRail} .track .thumb`);
  const box = (await thumb.boundingBox())!;
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX, startY + 200, { steps: 12 });
  await page.mouse.up();

  const scrolled = await page.evaluate(() => window.scrollY);
  expect(scrolled).toBeGreaterThan(150);

  // Pointer capture released: moving away without a button held changes nothing.
  await page.mouse.move(startX, startY + 400);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
});

test("the thumb follows a scroll it did not initiate", async ({ page }) => {
  const thumb = page.locator(`${pageRail} .track .thumb`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => (await thumb.boundingBox())?.y ?? -1).toBeLessThan(200);
  const before = (await thumb.boundingBox())!.y;

  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect.poll(async () => (await thumb.boundingBox())?.y ?? -1).toBeGreaterThan(before);
});
