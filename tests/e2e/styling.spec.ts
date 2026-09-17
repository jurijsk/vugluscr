import { expect, test } from "@playwright/test";

/* The structure/theme split, which is a contract and not an implementation
 * detail: layout is the library's and arrives without anything to import,
 * while the theme is the consumer's to replace.
 *
 * If the structural rules ever move back into an importable stylesheet, the
 * first test here fails — a consumer that forgot the import would otherwise
 * get a silently broken scrollbar rather than an unstyled one. */

const pageRail = ".vugluscr:not(.is_embedded)";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector(`${pageRail} .track canvas`);
});

test("injects its structural stylesheet, once, however many rails mount", async ({ page }) => {
  await expect(page.locator(".vugluscr")).toHaveCount(2);
  await expect(page.locator('style[data-vugluscr="structure"]')).toHaveCount(1);
});

test("the layout the mechanism depends on comes from that injection", async ({ page }) => {
  const computed = await page.evaluate((selector) => {
    const rail = document.querySelector(selector)!;
    const scrollbar = rail.querySelector(".scrollbar")!;
    return {
      scrollbarPointerEvents: getComputedStyle(scrollbar).pointerEvents,
      // The overlay is click-through, but its panes are not — that routing
      // is what lets the track be dragged without trapping the page.
      trackPointerEvents: getComputedStyle(rail.querySelector(".track")!).pointerEvents,
      trackOverflow: getComputedStyle(rail.querySelector(".track")!).overflow,
      canvasPosition: getComputedStyle(rail.querySelector(".track canvas")!).position,
    };
  }, pageRail);

  expect(computed).toEqual({
    scrollbarPointerEvents: "none",
    trackPointerEvents: "auto",
    trackOverflow: "hidden",
    canvasPosition: "absolute",
  });
});

test("hides the native scrollbar of whatever it takes over", async ({ page }) => {
  const widths = await page.evaluate(() => ({
    page: getComputedStyle(document.documentElement).scrollbarWidth,
    panel: getComputedStyle(document.getElementById("panel")!).scrollbarWidth,
  }));
  expect(widths).toEqual({ page: "none", panel: "none" });
});

test("an unlayered consumer rule beats the theme without !important", async ({ page }) => {
  const before = await page.evaluate(
    (selector) => getComputedStyle(document.querySelector(`${selector} .track`)!).backgroundColor,
    pageRail,
  );
  expect(before).toBe("color(srgb 0.47451 0.47451 0.47451 / 0.11)");

  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = ".vugluscr .track { background-color: rgb(1, 2, 3); }";
    document.head.appendChild(style);
  });

  const after = await page.evaluate(
    (selector) => getComputedStyle(document.querySelector(`${selector} .track`)!).backgroundColor,
    pageRail,
  );
  expect(after).toBe("rgb(1, 2, 3)");
});
