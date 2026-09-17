/*---------------------------------------------------------------------------------------------
 *  vugluscr — Base class for scroll track overlays (minimap, overview ruler)
 *  Unified behavior: click anywhere to scroll, continue dragging without lifting
 *--------------------------------------------------------------------------------------------*/

import { Disposable } from "./lifecycle.js";
import { createCachedDomNode, CachedDomNode } from "./CachedDomNode.js";
import { Scrollable } from "./Scrollable.js";
import {
  centredThumbTop,
  computeTrackGeometry,
  scrollTopForThumbTop,
  thumbTopForScrollTop,
  type TrackGeometry,
} from "./trackGeometry.js";

/**
 * How far the pointer may wander during a press on the thumb and still count as a click rather
 * than a drag. Wide enough to absorb the hand's own tremor on the way back up, narrow enough that
 * a deliberate movement is never mistaken for a click — and the cost of guessing wrong either way
 * is small, since both outcomes move the view to somewhere within a thumb height of each other.
 */
const CLICK_SLOP = 3;

export abstract class ScrollTrackOverlay extends Disposable {
  protected readonly scrollable: Scrollable;
  public readonly domNode: CachedDomNode<HTMLElement>;
  protected readonly surfaceElement: HTMLCanvasElement | SVGSVGElement;
  protected readonly thumb: CachedDomNode<HTMLElement>;

  protected viewportHeight = 0;
  protected isDragging = false;

  constructor(
    scrollable: Scrollable,
    className: string,
    width: number,
    surfaceElement: HTMLCanvasElement | SVGSVGElement,
    ariaHidden?: boolean,
  ) {
    super();
    this.scrollable = scrollable;
    this.surfaceElement = surfaceElement;

    this.domNode = createCachedDomNode(document.createElement("div"));
    this.domNode.setClassName(className);
    this.domNode.setWidth(width);
    if (ariaHidden) {
      this.domNode.domNode.setAttribute("aria-hidden", "true");
    }

    this.domNode.domNode.appendChild(this.surfaceElement);

    this.thumb = createCachedDomNode(document.createElement("div"));
    this.thumb.setClassName(this.getThumbClassName());
    this.domNode.appendChild(this.thumb);

    // One handler for both: pressing the thumb and pressing the bare track do the same thing.
    this.surfaceElement.addEventListener("pointerdown", (event) =>
      this.onPointerDown(event as PointerEvent),
    );
    this.thumb.domNode.addEventListener("pointerdown", (event) => this.onPointerDown(event));

    this.register(
      scrollable.onScroll(() => {
        this.onScroll();
      }),
    );
  }

  /** Subclasses must provide their thumb class name */
  protected abstract getThumbClassName(): string;

  /** Subclasses must implement surface rendering */
  protected abstract renderSurface(): void;

  /** Handle native scroll updates */
  protected onScroll(): void {
    this.updateThumb();
  }

  public layout(height: number): void {
    this.viewportHeight = height;
    this.domNode.setHeight(height);
    this.renderSurface();
    this.updateThumb();
  }

  public renderNow(): void {
    this.renderSurface();
    this.updateThumb();
  }

  /**
   * A press anywhere on the rail — bare track or the thumb itself — puts the thumb's centre where
   * the pointer is, and continues into a drag.
   *
   * The thumb is deliberately not exempt from the centring. Grabbing it at an offset, the way a
   * native scrollbar does, means a press on the thumb can only ever do nothing: the one place on
   * the rail where a small correction is most natural to reach for is the one place that ignores
   * you.
   *
   * WHEN it centres differs by where the press landed, though, and that matters more than it
   * sounds. On bare track there is nothing to disturb, so it moves at once. On the thumb it waits
   * for release, because a press there is just as likely to be the start of a deliberate drag —
   * and centring immediately would make every such drag begin with a jolt of up to half a thumb
   * height, which on a long document is several screens. So the drag keeps the offset it was
   * grabbed by, and the nudge is applied on release only if the pointer never really travelled.
   */
  protected onPointerDown(event: PointerEvent): void {
    event.preventDefault();
    event.stopPropagation();

    const surfaceRect = this.surfaceElement.getBoundingClientRect();
    const pointerY = event.clientY - surfaceRect.top;
    const geometry = this.getTrackGeometry();
    const thumbTop = thumbTopForScrollTop(
      this.scrollable.getCurrentScrollPosition().scrollTop,
      geometry,
    );
    const onThumb = pointerY >= thumbTop && pointerY <= thumbTop + geometry.thumbHeight;

    if (!onThumb) {
      this.scrollable.setScrollPositionNow({
        scrollTop: scrollTopForThumbTop(centredThumbTop(pointerY, geometry), geometry),
      });
    }

    this.startDrag(event, pointerY, onThumb);
  }

  /**
   * Start a drag from `startY`.
   *
   * `nudgeOnRelease` defers the centring described in {@link onPointerDown}: the press landed on
   * the thumb, so the view holds still while the pointer might yet turn out to be dragging, and
   * centres only if it comes back up without having gone anywhere.
   */
  private startDrag(event: PointerEvent, startY: number, nudgeOnRelease: boolean): void {
    this.isDragging = true;

    const dragStartScrollTop = this.scrollable.getCurrentScrollPosition().scrollTop;
    const geometry = this.getTrackGeometry();
    const startThumbTop = thumbTopForScrollTop(dragStartScrollTop, geometry);
    let travelled = 0;

    this.thumb.toggleClassName("active", true);
    this.thumb.domNode.setPointerCapture(event.pointerId);

    const onMove = (moveEvent: PointerEvent) => {
      if (!this.isDragging) {
        return;
      }
      const surfaceRect = this.surfaceElement.getBoundingClientRect();
      const delta = moveEvent.clientY - surfaceRect.top - startY;
      travelled = Math.max(travelled, Math.abs(delta));
      // Drive the thumb straight off the pointer rather than letting it fall out of the new
      // scroll position: deriving it costs a frame, and a frame at 33 ms during a 1261 px/s drag
      // is a 42 px gap between the thumb and the cursor holding it. updateThumb stands back
      // while isDragging.
      this.thumb.setTop(Math.min(geometry.maxThumbTop, Math.max(0, startThumbTop + delta)));
      this.scrollable.setScrollPositionNow({
        scrollTop: dragStartScrollTop + delta * geometry.scrollPerTrackPx,
      });
    };

    const onUp = () => {
      this.isDragging = false;
      this.thumb.toggleClassName("active", false);
      // It never became a drag, so honour the press as a click and centre the thumb on it.
      if (nudgeOnRelease && travelled <= CLICK_SLOP) {
        this.scrollable.setScrollPositionNow({
          scrollTop: scrollTopForThumbTop(centredThumbTop(startY, geometry), geometry),
        });
      }
      this.updateThumb(); // resync to the real scroll position now the pin is released
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
    };

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
  }

  protected updateThumb(): void {
    const dimensions = this.scrollable.getScrollDimensions();
    if (dimensions.scrollHeight <= 0) {
      return;
    }
    const geometry = this.getTrackGeometry();
    this.thumb.setHeight(geometry.thumbHeight);

    // A drag owns the thumb's position (see startDrag). setScrollPositionNow fires onScroll
    // synchronously, so without this the pin would be overwritten within the same call.
    if (this.isDragging) {
      return;
    }
    const scrollTop = this.scrollable.getCurrentScrollPosition().scrollTop;
    this.thumb.setTop(thumbTopForScrollTop(scrollTop, geometry));
  }

  /**
   * Track geometry for the current dimensions.
   *
   * The arithmetic itself lives in trackGeometry.ts, free of the DOM and unit-tested there; this
   * only feeds it the current dimensions.
   */
  protected getTrackGeometry(): TrackGeometry {
    const d = this.scrollable.getScrollDimensions();
    return computeTrackGeometry(this.viewportHeight, d.height, d.scrollHeight);
  }
}
