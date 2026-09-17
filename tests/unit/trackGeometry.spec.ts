import { describe, expect, it } from "vitest";
import {
  MIN_THUMB_HEIGHT,
  centredThumbTop,
  computeTrackGeometry,
  scrollTopForThumbTop,
  thumbTopForScrollTop,
} from "../../src/trackGeometry.js";

/* The scroll-to-thumb arithmetic, which is where a very long document breaks things that look
 * fine at ordinary lengths. Two regimes matter and behave differently:
 *
 *   ORDINARY  the proportional thumb is taller than the floor, so nothing is clamped;
 *   CLAMPED   content is roughly 50× the viewport or more, the floor binds, and every mapping
 *             has to account for a thumb that is taller than its share of the track.
 *
 * The clamped regime is the one that shipped broken: the thumb hung past the bottom of its track
 * and a full-length drag stopped ~25 viewports short of the end. */

/** The case that motivated all of this: a real Epic chart print in a laptop-height track. */
const HUGE = { track: 989, viewport: 989, scrollHeight: 1_362_873 };
/** A page a few screens long — the floor never binds here. */
const ORDINARY = { track: 900, viewport: 900, scrollHeight: 4_500 };

describe("computeTrackGeometry", () => {
  it("sizes the thumb proportionally when there is room for it", () => {
    const g = computeTrackGeometry(ORDINARY.track, ORDINARY.viewport, ORDINARY.scrollHeight);
    expect(g.thumbHeight).toBeCloseTo((900 * 900) / 4500, 6);
    expect(g.thumbHeight).toBeGreaterThan(MIN_THUMB_HEIGHT);
  });

  it("floors the thumb on a very long document, where its share would be sub-pixel", () => {
    const g = computeTrackGeometry(HUGE.track, HUGE.viewport, HUGE.scrollHeight);
    expect((HUGE.track * HUGE.viewport) / HUGE.scrollHeight).toBeLessThan(1);
    expect(g.thumbHeight).toBe(MIN_THUMB_HEIGHT);
  });

  it("never draws a thumb taller than the track", () => {
    // Content barely taller than the viewport, in a track shorter than the floor.
    const g = computeTrackGeometry(12, 900, 901);
    expect(g.thumbHeight).toBeLessThanOrEqual(12);
    expect(g.maxThumbTop).toBe(0);
  });

  it("derives the gain from the thumb's travel, not from the whole track", () => {
    const g = computeTrackGeometry(HUGE.track, HUGE.viewport, HUGE.scrollHeight);
    const travel = HUGE.track - MIN_THUMB_HEIGHT;
    expect(g.scrollPerTrackPx).toBeCloseTo(g.maxScrollTop / travel, 6);
    // Dividing by the track instead is the bug this replaced — it under-reports.
    expect(g.scrollPerTrackPx).toBeGreaterThan(g.maxScrollTop / HUGE.track);
  });

  it("reports no gain and no travel when the content fits", () => {
    const g = computeTrackGeometry(900, 900, 900);
    expect(g.maxScrollTop).toBe(0);
    expect(g.scrollPerTrackPx).toBe(0);
  });

  it("survives a zero-height scroller without producing NaN", () => {
    for (const g of [computeTrackGeometry(0, 0, 0), computeTrackGeometry(900, 0, 0)]) {
      expect(Number.isFinite(g.thumbHeight)).toBe(true);
      expect(Number.isFinite(g.maxThumbTop)).toBe(true);
      expect(Number.isFinite(g.maxScrollTop)).toBe(true);
      expect(Number.isFinite(g.scrollPerTrackPx)).toBe(true);
    }
  });
});

describe("thumbTopForScrollTop", () => {
  it("puts the thumb at the top at rest and flush with the track's end at full scroll", () => {
    const g = computeTrackGeometry(HUGE.track, HUGE.viewport, HUGE.scrollHeight);
    expect(thumbTopForScrollTop(0, g)).toBe(0);
    // The regression: the thumb's BOTTOM must land on the track's end, not past it. It used to
    // overhang by MIN_THUMB_HEIGHT minus the proportional height — 19.3 px, clipped out of sight
    // by the track's `overflow: hidden`, so the thumb simply vanished at the end of the document.
    expect(thumbTopForScrollTop(g.maxScrollTop, g) + g.thumbHeight).toBeCloseTo(HUGE.track, 6);
  });

  it("clamps a scroll position beyond either end", () => {
    const g = computeTrackGeometry(HUGE.track, HUGE.viewport, HUGE.scrollHeight);
    expect(thumbTopForScrollTop(-5000, g)).toBe(0);
    expect(thumbTopForScrollTop(g.maxScrollTop * 2, g)).toBeCloseTo(g.maxThumbTop, 6);
  });

  it("pins the thumb at the top when nothing scrolls", () => {
    expect(thumbTopForScrollTop(0, computeTrackGeometry(900, 900, 900))).toBe(0);
  });
});

describe("scrollTopForThumbTop", () => {
  it("round-trips with thumbTopForScrollTop", () => {
    const g = computeTrackGeometry(HUGE.track, HUGE.viewport, HUGE.scrollHeight);
    for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
      const scrollTop = g.maxScrollTop * fraction;
      expect(scrollTopForThumbTop(thumbTopForScrollTop(scrollTop, g), g)).toBeCloseTo(scrollTop, 3);
    }
  });

  it("reaches the very end when the thumb reaches the end of its travel", () => {
    // The other half of the old bug: a full-length drag stopped ~24 500 px short.
    const g = computeTrackGeometry(HUGE.track, HUGE.viewport, HUGE.scrollHeight);
    expect(scrollTopForThumbTop(g.maxThumbTop, g)).toBeCloseTo(g.maxScrollTop, 3);
  });
});

describe("centredThumbTop", () => {
  it("centres the thumb on the pointer", () => {
    const g = computeTrackGeometry(HUGE.track, HUGE.viewport, HUGE.scrollHeight);
    const top = centredThumbTop(500, g);
    expect(top + g.thumbHeight / 2).toBeCloseTo(500, 6);
  });

  it("clamps at both ends rather than hanging off the track", () => {
    const g = computeTrackGeometry(HUGE.track, HUGE.viewport, HUGE.scrollHeight);
    expect(centredThumbTop(0, g)).toBe(0);
    expect(centredThumbTop(HUGE.track, g)).toBe(g.maxThumbTop);
  });

  it("moves the view when the press lands off the thumb's middle", () => {
    // This is the behaviour a native scrollbar lacks: pressing the thumb itself, slightly above
    // its middle, steps the view back instead of doing nothing at all.
    const g = computeTrackGeometry(HUGE.track, HUGE.viewport, HUGE.scrollHeight);
    const restingTop = thumbTopForScrollTop(g.maxScrollTop / 2, g);
    const middle = restingTop + g.thumbHeight / 2;

    const above = scrollTopForThumbTop(centredThumbTop(middle - 6, g), g);
    const below = scrollTopForThumbTop(centredThumbTop(middle + 6, g), g);

    expect(above).toBeLessThan(g.maxScrollTop / 2);
    expect(below).toBeGreaterThan(g.maxScrollTop / 2);
    // A press exactly on the middle is a no-op, which is what makes the rest feel like a nudge.
    expect(scrollTopForThumbTop(centredThumbTop(middle, g), g)).toBeCloseTo(g.maxScrollTop / 2, 3);
  });
});
