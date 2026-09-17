/*---------------------------------------------------------------------------------------------
 *  vugluscr — track geometry
 *  The arithmetic that maps between a scroll position and a thumb position
 *--------------------------------------------------------------------------------------------*/

/**
 * Smallest thumb we will draw. A strictly proportional thumb vanishes on a very long document:
 * on a 1.6 M px document in a 989 px track the proportional height is 0.72 px, which is not a
 * grab target at all.
 *
 * Deliberately a constant here and not a `min-height` in the stylesheet. The positioning maths
 * below has to agree with the height that actually renders — a CSS floor would raise the drawn
 * box while `thumbTop` went on being computed from the unclamped value, which is a thumb that
 * slides off the bottom of its own track as the document ends.
 */
export const MIN_THUMB_HEIGHT = 20;

export interface TrackGeometry {
  /** Height the thumb is drawn at, never below {@link MIN_THUMB_HEIGHT}. */
  thumbHeight: number;
  /** How far the thumb's TOP can travel: the track minus the thumb's own height. */
  maxThumbTop: number;
  /** How far the content can scroll. */
  maxScrollTop: number;
  /** Drag gain: content pixels per pixel the thumb moves. */
  scrollPerTrackPx: number;
}

/**
 * Derive the track's geometry.
 *
 * `scrollPerTrackPx` divides by the thumb's TRAVEL, not by the track. The thumb's top can never
 * reach the bottom of the track — the thumb's own height is in the way — so dividing by the track
 * under-reports the gain by exactly the clamped thumb's share. That error is invisible until the
 * `MIN_THUMB_HEIGHT` floor binds, i.e. once the content is roughly 50× the viewport; on a 1.6 M px
 * document it made the gain 1380 against a true 1407, which left about 25 viewports of content
 * unreachable by dragging the thumb to the end of its track, and hung the thumb 19 px past the
 * track's bottom edge where the track's `overflow: hidden` clipped it out of sight entirely.
 *
 * Pure, and separate from the DOM for that reason: this is the part worth testing exhaustively.
 *
 * @param trackHeight    Height of the rail the thumb slides in.
 * @param viewportHeight Height of the scroller's visible area.
 * @param scrollHeight   Total height of the scrollable content.
 */
export function computeTrackGeometry(
  trackHeight: number,
  viewportHeight: number,
  scrollHeight: number,
): TrackGeometry {
  const thumbHeight =
    scrollHeight > 0
      ? Math.min(trackHeight, Math.max(MIN_THUMB_HEIGHT, (trackHeight * viewportHeight) / scrollHeight))
      : trackHeight;
  const maxThumbTop = Math.max(0, trackHeight - thumbHeight);
  const maxScrollTop = Math.max(0, scrollHeight - viewportHeight);
  return {
    thumbHeight,
    maxThumbTop,
    maxScrollTop,
    scrollPerTrackPx: maxThumbTop > 0 ? maxScrollTop / maxThumbTop : 0,
  };
}

/** Where the thumb's top belongs for a given scroll position. */
export function thumbTopForScrollTop(scrollTop: number, geometry: TrackGeometry): number {
  if (geometry.maxScrollTop <= 0) {
    return 0;
  }
  const clamped = clamp(scrollTop, 0, geometry.maxScrollTop);
  return (clamped / geometry.maxScrollTop) * geometry.maxThumbTop;
}

/** The inverse: where the content belongs for a given thumb top. */
export function scrollTopForThumbTop(thumbTop: number, geometry: TrackGeometry): number {
  return clamp(thumbTop, 0, geometry.maxThumbTop) * geometry.scrollPerTrackPx;
}

/**
 * Thumb top that centres the thumb on `pointerY`, clamped into the track.
 *
 * Used for a press anywhere on the rail — bare track or the thumb itself. Centring on the thumb
 * too is what makes a small correction possible: press slightly above the thumb's middle and the
 * view steps back by that much. Grabbing it at an offset instead, the way a native scrollbar
 * does, means a press that lands on the thumb can only ever do nothing.
 */
export function centredThumbTop(pointerY: number, geometry: TrackGeometry): number {
  return clamp(pointerY - geometry.thumbHeight / 2, 0, geometry.maxThumbTop);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
