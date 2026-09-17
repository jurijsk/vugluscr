import { expect, test } from "@playwright/test";

/* Behaviour the library owns in TypeScript rather than in the theme, so that
 * restyling can change how the scrollbar looks but never what it does. */

const pageRail = ".vugluscr:not(.is_embedded)";
const embeddedRail = ".vugluscr.is_embedded";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector(`${pageRail} .track canvas`);
});

test("shows the minimap's viewport indicator on hover and hides it on leave", async ({ page }) => {
  const minimap = page.locator(`${pageRail} .minimap`);
  const thumb = page.locator(`${pageRail} .minimap .thumb`);

  await expect(thumb).toHaveCSS("opacity", "0");
  await minimap.hover();
  await expect(thumb).toHaveCSS("opacity", "1");

  // Move the pointer off the rail entirely.
  await page.mouse.move(10, 10);
  await expect(thumb).toHaveCSS("opacity", "0");
});

test("hides itself when the content no longer overflows, and comes back when it does", async ({
  page,
}) => {
  const rail = page.locator(embeddedRail);
  await expect(rail).toBeVisible();

  await page.evaluate(() => {
    document.querySelectorAll<HTMLElement>("#panelContent .filler").forEach((filler) => {
      filler.style.display = "none";
    });
  });
  await expect(rail).toBeHidden();

  await page.evaluate(() => {
    document.querySelectorAll<HTMLElement>("#panelContent .filler").forEach((filler) => {
      filler.style.removeProperty("display");
    });
  });
  await expect(rail).toBeVisible();
});

test("releases the gutter it reserves while hidden, so content reflows into it", async ({
  page,
}) => {
  const gutterWhileShown = await page.evaluate(
    () => document.querySelector<HTMLElement>(".panel-host")!.style.paddingRight,
  );
  expect(gutterWhileShown).not.toBe("");

  await page.evaluate(() => {
    document.querySelectorAll<HTMLElement>("#panelContent .filler").forEach((filler) => {
      filler.style.display = "none";
    });
  });
  await expect
    .poll(async () =>
      page.evaluate(() => document.querySelector<HTMLElement>(".panel-host")!.style.paddingRight),
    )
    .toBe("");
});

test("forwards a wheel over its own panes to the scroller underneath", async ({ page }) => {
  /* The overlay's panes take `pointer-events: auto` so they can be clicked and
   * dragged, which also means they swallow wheel events. They are a DOM
   * sibling of the scroller, so the browser's scroll chaining cannot reach it
   * from there — the delta has to be forwarded explicitly. Without that, the
   * wheel simply dies over the scrollbar. */
  await page.evaluate(() => document.getElementById("panel")!.scrollTo(0, 0));

  await page.locator(`${embeddedRail} .minimap`).hover();
  await page.mouse.wheel(0, 240);
  await expect
    .poll(async () => page.evaluate(() => document.getElementById("panel")!.scrollTop))
    .toBeGreaterThan(0);
  const afterMinimap = await page.evaluate(() => document.getElementById("panel")!.scrollTop);

  await page.locator(`${embeddedRail} .track`).hover();
  await page.mouse.wheel(0, 240);
  await expect
    .poll(async () => page.evaluate(() => document.getElementById("panel")!.scrollTop))
    .toBeGreaterThan(afterMinimap);
});

test("draws a marker per position it is handed, and clears them on request", async ({ page }) => {
  const canvas = page.locator(`${pageRail} .track canvas`);
  const blank = await canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());

  await page.getByRole("button", { name: "Mark every" }).click();
  await expect(page.locator("#status")).toContainText("on page");
  await expect
    .poll(async () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL()))
    .not.toBe(blank);

  await page.getByRole("button", { name: "Clear markers" }).click();
  await expect
    .poll(async () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL()))
    .toBe(blank);
});
