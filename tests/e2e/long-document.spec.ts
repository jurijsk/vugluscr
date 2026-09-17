import { expect, test, type Page } from "@playwright/test";

/* The regime an ordinary page never reaches: ~1.07 M px of scroll in a laptop-height track, so
 * roughly 950 content pixels per pixel of track and a proportional thumb well under a pixel tall.
 *
 * Everything here passes trivially at ordinary document lengths — which is exactly why these
 * failures shipped. Both were only visible once MIN_THUMB_HEIGHT binds and the thumb is taller
 * than its share of the track. See tests/unit/trackGeometry.spec.ts for the arithmetic; this
 * covers the same ground through a real pointer.
 *
 * The document is whichever .md sits in test-rig/, rendered under `content-visibility`, so
 * scrollHeight genuinely moves as fresh territory comes into view. Tolerances below are stated in
 * viewports for that reason, not in pixels — the rail has to survive a scroller that resizes
 * underneath it, and pinning an exact pixel would be testing the rig's rendering, not the rail.
 *
 * The fixture is gitignored, so these skip rather than fail where there is none — a clone with no
 * fixture should report "not run", not a wall of red suggesting the rail is broken. */

const rail = ".vugluscr.is_embedded";

async function gotoRig(page: Page): Promise<void> {
  await page.goto("/long-document.html");

  // The rig names its fixture before it can fail, so absence is distinguishable from breakage.
  const fixture = await page.evaluate(
    () => (window as unknown as { vugluscrLongDocument?: { fixture: string | null } })
      .vugluscrLongDocument?.fixture ?? null,
  );
  test.skip(fixture === null, "no long-document fixture in test-rig/ — see .gitignore");

  await page.waitForSelector(`${rail} .track .thumb`);
  // The document streams in; wait until the scroller is genuinely enormous before measuring.
  await expect
    .poll(async () => page.evaluate(() => document.getElementById("viewer")!.scrollHeight), {
      timeout: 60_000,
    })
    .toBeGreaterThan(500_000);
}

function metrics(page: Page) {
  return page.evaluate(() => {
    const viewer = document.getElementById("viewer")!;
    return {
      scrollTop: viewer.scrollTop,
      maxScrollTop: viewer.scrollHeight - viewer.clientHeight,
      viewportHeight: viewer.clientHeight,
    };
  });
}

test.describe("long document", () => {
  test.beforeEach(async ({ page }) => {
    await gotoRig(page);
  });

  test("floors the thumb so it stays grabbable when its share is sub-pixel", async ({ page }) => {
    const thumb = page.locator(`${rail} .track .thumb`);
    const box = (await thumb.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(20);
  });

  test("keeps the thumb inside its track at the very end of the document", async ({ page }) => {
    await page.evaluate(() => {
      const viewer = document.getElementById("viewer")!;
      viewer.scrollTo(0, viewer.scrollHeight);
    });

    const track = page.locator(`${rail} .track`);
    const thumb = page.locator(`${rail} .track .thumb`);
    // It used to hang MIN_THUMB_HEIGHT minus its proportional height past the bottom — clipped
    // away by the track's `overflow: hidden`, so the thumb disappeared exactly when you most
    // wanted to see where you were.
    await expect
      .poll(async () => {
        const trackBox = (await track.boundingBox())!;
        const thumbBox = (await thumb.boundingBox())!;
        return thumbBox.y + thumbBox.height - (trackBox.y + trackBox.height);
      })
      .toBeLessThanOrEqual(1);
  });

  test("a drag to the end of the thumb's travel reaches the end of the document", async ({
    page,
  }) => {
    await page.evaluate(() => document.getElementById("viewer")!.scrollTo(0, 0));

    const track = page.locator(`${rail} .track`);
    const thumb = page.locator(`${rail} .track .thumb`);
    const trackBox = (await track.boundingBox())!;
    const thumbBox = (await thumb.boundingBox())!;
    const x = thumbBox.x + thumbBox.width / 2;

    await page.mouse.move(x, thumbBox.y + thumbBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, trackBox.y + trackBox.height - thumbBox.height / 2, { steps: 40 });
    await page.mouse.up();

    // Deriving the gain from the track rather than the thumb's travel left this about 25
    // viewports short of the end.
    const { scrollTop, maxScrollTop, viewportHeight } = await metrics(page);
    expect(maxScrollTop - scrollTop).toBeLessThan(viewportHeight);
  });

  test("pressing the thumb off its middle nudges the view instead of doing nothing", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const viewer = document.getElementById("viewer")!;
      viewer.scrollTo(0, (viewer.scrollHeight - viewer.clientHeight) / 2);
    });

    const thumb = page.locator(`${rail} .track .thumb`);
    const press = async (offsetFromMiddle: number): Promise<number> => {
      const box = (await thumb.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + offsetFromMiddle);
      await page.mouse.down();
      await page.mouse.up();
      return (await metrics(page)).scrollTop;
    };

    const before = (await metrics(page)).scrollTop;
    // A native scrollbar grabs the thumb at an offset, so a press on it moves nothing at all —
    // the one spot on the rail where a small correction is most natural to reach for.
    expect(await press(-8)).toBeLessThan(before);

    const middle = (await metrics(page)).scrollTop;
    expect(await press(8)).toBeGreaterThan(middle);
  });

  test("pressing the thumb's middle leaves the view where it is", async ({ page }) => {
    await page.evaluate(() => {
      const viewer = document.getElementById("viewer")!;
      viewer.scrollTo(0, (viewer.scrollHeight - viewer.clientHeight) / 2);
    });

    const before = (await metrics(page)).scrollTop;
    const thumb = page.locator(`${rail} .track .thumb`);
    const box = (await thumb.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.up();

    // The nudge above is only comfortable because the middle is a no-op: you can press the thumb
    // to grab it without the view jumping first.
    //
    // Stated in TRACK pixels, which is the only honest unit here — one pixel of track is ~950
    // content pixels at this ratio, so sub-pixel rounding in the hit position is worth most of a
    // viewport. Anything under a track pixel is "did not move".
    const { scrollTop, maxScrollTop } = await metrics(page);
    const trackHeight = (await page.locator(`${rail} .track`).boundingBox())!.height;
    const contentPerTrackPx = maxScrollTop / trackHeight;
    expect(Math.abs(scrollTop - before)).toBeLessThan(contentPerTrackPx);
  });

  test("grabbing the thumb off its centre does not jolt the view before the drag", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const viewer = document.getElementById("viewer")!;
      viewer.scrollTo(0, (viewer.scrollHeight - viewer.clientHeight) / 2);
    });
    const { scrollTop: before, maxScrollTop } = await metrics(page);
    // The gain the drag will use is the one in force NOW — `scrollHeight` grows as blocks render,
    // so measuring it after the drag describes a different scroller than the one that was dragged.
    const trackHeight = (await page.locator(`${rail} .track`).boundingBox())!.height;
    const perTrackPx = maxScrollTop / trackHeight;

    const thumb = page.locator(`${rail} .track .thumb`);
    const box = (await thumb.boundingBox())!;
    const x = box.x + box.width / 2;
    const grabY = box.y + box.height / 2 - 8;

    // Press well off the thumb's centre — the case that used to centre immediately and throw the
    // view several screens before the drag had even begun. This is the regression assertion: the
    // press alone must move nothing at all.
    await page.mouse.move(x, grabY);
    await page.mouse.down();
    expect((await metrics(page)).scrollTop).toBe(before);

    await page.mouse.move(x, grabY + 150, { steps: 15 });
    await page.mouse.up();

    // And the drag keeps the offset it was grabbed by, so the view tracks the 150 px travelled
    // rather than 158. Loose on purpose: the scroller resizes under the drag as content-visibility
    // resolves blocks, so this is a sanity check on the magnitude and the assertion above is what
    // actually pins the behaviour.
    const moved = (await metrics(page)).scrollTop - before;
    expect(moved).toBeGreaterThan(140 * perTrackPx);
    expect(moved).toBeLessThan(160 * perTrackPx);
  });

  test("clicking the bare track puts the thumb under the pointer", async ({ page }) => {
    const track = page.locator(`${rail} .track`);
    const thumb = page.locator(`${rail} .track .thumb`);
    const trackBox = (await track.boundingBox())!;
    const targetY = trackBox.y + trackBox.height * 0.7;

    await page.mouse.move(trackBox.x + trackBox.width / 2, targetY);
    await page.mouse.down();
    await page.mouse.up();

    const thumbBox = (await thumb.boundingBox())!;
    expect(Math.abs(thumbBox.y + thumbBox.height / 2 - targetY)).toBeLessThanOrEqual(2);
  });
});
