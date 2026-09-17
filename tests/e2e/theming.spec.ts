import { expect, test, type Page } from "@playwright/test";

/* Retheming from CSS, including the parts painted onto a canvas.
 *
 * Markers are canvas pixels, so nothing about them is reachable from a
 * stylesheet unless the library reads the values back out at paint time. These
 * tests pin that it does — without them, "make the occurrence markers louder"
 * or "recolour them" silently becomes a code change for every consumer.
 *
 * Markers are pushed through the rig's exposed `Scrollbar` rather than through
 * its buttons, so each test controls the exact offsets it measures. */

const pageRail = ".vugluscr:not(.is_embedded)";

async function setToken(page: Page, declaration: string): Promise<void> {
  await page.evaluate((text) => {
    const style = document.createElement("style");
    style.textContent = `:root { ${text} }`;
    document.head.appendChild(style);
  }, declaration);
}

/** Paint a single point marker at `start`, optionally with its own colour. */
async function paintMarker(page: Page, start: number, color?: string): Promise<void> {
  await page.evaluate(
    ({ start, color }) => {
      const rig = (
        window as unknown as { vugluscrRig: { pageScrollbar: { setMarkers(m: unknown[]): void } } }
      ).vugluscrRig;
      rig.pageScrollbar.setMarkers([color ? { start, color } : { start }]);
    },
    { start, color },
  );
}

/** The painted rows of the marker canvas, and the colour of the first one. */
async function paintedRows(page: Page): Promise<{ rows: number; color: number[] }> {
  return page.evaluate((selector) => {
    const canvas = document.querySelector<HTMLCanvasElement>(`${selector} .track canvas`)!;
    const context = canvas.getContext("2d")!;
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    let rows = 0;
    let color: number[] = [];
    for (let y = 0; y < height; y += 1) {
      const alpha = data[(y * width + Math.floor(width / 2)) * 4 + 3];
      if (alpha > 8) {
        rows += 1;
        if (color.length === 0) {
          const i = (y * width + Math.floor(width / 2)) * 4;
          color = [data[i], data[i + 1], data[i + 2]];
        }
      }
    }
    return { rows, color };
  }, pageRail);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector(`${pageRail} .track canvas`);
});

test("--vugluscr_marker_min_height sets how thick a single-position marker is drawn", async ({
  page,
}) => {
  await paintMarker(page, 1200, "rgb(255, 0, 0)");
  const atDefault = (await paintedRows(page)).rows;
  expect(atDefault).toBeGreaterThan(0);

  await setToken(page, "--vugluscr_marker_min_height: 12px;");
  await paintMarker(page, 1200, "rgb(255, 0, 0)");

  const raised = (await paintedRows(page)).rows;
  expect(raised).toBeGreaterThan(atDefault * 2);
});

test("--vugluscr_marker_color colours markers that carry none of their own", async ({ page }) => {
  await setToken(page, "--vugluscr_marker_color: rgb(0, 0, 255);");
  await paintMarker(page, 1200);

  const painted = await paintedRows(page);
  expect(painted.rows).toBeGreaterThan(0);
  expect(painted.color).toEqual([0, 0, 255]);
});

test("a marker's own colour still wins over the token", async ({ page }) => {
  await setToken(page, "--vugluscr_marker_color: rgb(0, 0, 255);");
  await paintMarker(page, 1200, "rgb(0, 255, 0)");

  expect((await paintedRows(page)).color).toEqual([0, 255, 0]);
});

test("the marker colour token is resolved before the canvas sees it", async ({ page }) => {
  // A canvas cannot parse `color-mix()`; riding on `color` means the browser
  // has already reduced it to a plain colour.
  await setToken(
    page,
    "--vugluscr_marker_color: color-mix(in srgb, rgb(255, 0, 0) 100%, transparent);",
  );
  await paintMarker(page, 1200);

  expect((await paintedRows(page)).color).toEqual([255, 0, 0]);
});

test("one colour retints the whole rail, markers included", async ({ page }) => {
  // The point of the single knob: a consumer sets this and nothing else.
  await setToken(page, "--vugluscr_color: rgb(0, 0, 255);");
  await paintMarker(page, 1200);

  // Every neutral surface becomes a tint of it, at its own strength.
  await expect(page.locator(`${pageRail} .track`)).toHaveCSS(
    "background-color",
    "color(srgb 0 0 1 / 0.11)",
  );
  await expect(page.locator(`${pageRail} .track .thumb`)).toHaveCSS(
    "background-color",
    "color(srgb 0 0 1 / 0.3)",
  );
  await expect(page.locator(`${pageRail} .minimap`)).toHaveCSS(
    "background-color",
    "color(srgb 0 0 1 / 0.11)",
  );

  // …including the canvas, which no stylesheet can reach on its own.
  expect((await paintedRows(page)).color).toEqual([0, 0, 255]);
});

test("a single token still overrides the tint it would have been", async ({ page }) => {
  await setToken(
    page,
    "--vugluscr_color: rgb(0, 0, 255); --vugluscr_thumb_background: rgb(255, 128, 0);",
  );

  await expect(page.locator(`${pageRail} .track .thumb`)).toHaveCSS(
    "background-color",
    "rgb(255, 128, 0)",
  );
  // Everything the consumer did not name still follows the central colour.
  await expect(page.locator(`${pageRail} .track`)).toHaveCSS(
    "background-color",
    "color(srgb 0 0 1 / 0.11)",
  );
});

test("thumb and track colours come from tokens, not from out-specifying selectors", async ({
  page,
}) => {
  await setToken(
    page,
    "--vugluscr_track_background: rgb(10, 20, 30); --vugluscr_thumb_background: rgb(40, 50, 60);",
  );

  await expect(page.locator(`${pageRail} .track`)).toHaveCSS("background-color", "rgb(10, 20, 30)");
  await expect(page.locator(`${pageRail} .track .thumb`)).toHaveCSS(
    "background-color",
    "rgb(40, 50, 60)",
  );
});

test("minimap block colours come from tokens too", async ({ page }) => {
  await setToken(page, "--vugluscr_minimap_background: rgb(11, 22, 33);");
  await expect(page.locator(`${pageRail} .minimap`)).toHaveCSS(
    "background-color",
    "rgb(11, 22, 33)",
  );
});
