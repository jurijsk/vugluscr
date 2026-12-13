/**
 * The canvas marker track: the rail's full height as one bitmap, repainted
 * whenever the marker set or the geometry changes.
 */

import { ScrollTrackOverlay } from "./ScrollTrackOverlay.js";
import { Scrollable } from "./Scrollable.js";

export type ScrollMarkerLane = "left" | "center" | "right" | "full";

export interface ScrollMarker {
  /** Pixel offset down the content where the marker starts. */
  start: number;
  /**
   * Pixel offset where it ends. A marker shorter than `minMarkerHeight` is
   * drawn at that height instead, so a single-line hit stays visible.
   *
   * @defaultValue `start` — a point marker
   */
  end?: number;
  /**
   * Any CSS colour. Markers are batched by colour when painted.
   *
   * @defaultValue the track's resolved `color`, which the theme drives from
   * `--vugluscr_marker_color` — so a consumer with one kind of marker can
   * colour them from CSS instead of passing a value per marker.
   */
  color?: string;
  /**
   * Which third of the track width to draw in, so marker kinds can sit
   * side by side instead of overlapping.
   *
   * @defaultValue `'full'` — the whole width
   */
  lane?: ScrollMarkerLane;
}

export interface ScrollbarTrackOptions {
  /** Track width in pixels. */
  width: number;
  /** Colour of the current-position indicator drawn by `setCursorOffset`. */
  cursorColor: string;
  /**
   * Shorter markers are grown to this height so they stay visible.
   *
   * A fallback: `--vugluscr_marker_min_height` on the track wins when set, so
   * marker prominence can be tuned from a stylesheet like everything else
   * about the rail's appearance.
   */
  minMarkerHeight: number;
}

const DEFAULT_OPTIONS: ScrollbarTrackOptions = {
  width: 14,
  cursorColor: "rgba(160, 160, 160, 0.8)",
  minMarkerHeight: 2,
};

export class ScrollbarTrack extends ScrollTrackOverlay {
  private readonly canvas: HTMLCanvasElement;
  private readonly options: ScrollbarTrackOptions;
  private markers: readonly ScrollMarker[] = [];
  private cursorOffset = -1;

  constructor(scrollable: Scrollable, options?: Partial<ScrollbarTrackOptions>) {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const canvas = document.createElement("canvas");
    super(scrollable, "track", opts.width, canvas, true);
    this.canvas = canvas;
    this.options = opts;
  }

  protected getThumbClassName(): string {
    return "thumb";
  }

  public get width(): number {
    return this.options.width;
  }

  public setMarkers(markers: readonly ScrollMarker[]): void {
    this.markers = markers;
  }

  /** Pixel offset of the caret / current-position indicator; negative hides it. */
  public setCursorOffset(offset: number): void {
    this.cursorOffset = offset;
  }

  /**
   * Appearance that a stylesheet gets to decide, resolved off the track's own
   * computed style.
   *
   * Markers are painted onto a canvas, so they are invisible to CSS unless the
   * values are read back out like this. Colour rides on the `color` property
   * rather than being read raw from the custom property, so the browser has
   * already resolved whatever the consumer wrote — `color-mix()`, a variable
   * chain, anything — into something the canvas understands.
   */
  private readMarkerStyling(): { minHeight: number; color: string } {
    const computed = getComputedStyle(this.domNode.domNode);
    const declaredMinHeight = Number.parseFloat(
      computed.getPropertyValue("--vugluscr_marker_min_height"),
    );
    return {
      minHeight: Number.isFinite(declaredMinHeight)
        ? declaredMinHeight
        : this.options.minMarkerHeight,
      color: computed.color,
    };
  }

  protected renderSurface(): void {
    const dpr = window.devicePixelRatio || 1;
    const width = this.options.width;
    const height = this.viewportHeight;

    // Setting a canvas's size allocates its bitmap again, even to the same size: only when it changed. It is cleared below either way.
    if (this.canvas.width !== Math.trunc(width * dpr) || this.canvas.height !== Math.trunc(height * dpr)) {
      this.canvas.width = width * dpr;
      this.canvas.height = height * dpr;
      this.canvas.style.width = width + "px";
      this.canvas.style.height = height + "px";
    }

    const context = this.canvas.getContext("2d")!;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.scale(dpr, dpr);
    context.clearRect(0, 0, width, height);

    const dimensions = this.scrollable.getScrollDimensions();
    if (dimensions.scrollHeight <= 0) {
      return;
    }

    const heightRatio = height / dimensions.scrollHeight;
    const styling = this.readMarkerStyling();
    const minHeight = styling.minHeight;
    const halfMinHeight = minHeight / 2;

    const markersByColor = new Map<string, ScrollMarker[]>();
    for (const marker of this.markers) {
      const color = marker.color ?? styling.color;
      const group = markersByColor.get(color) || [];
      group.push(marker);
      markersByColor.set(color, group);
    }

    for (const [color, markers] of markersByColor) {
      context.fillStyle = color;

      for (const marker of markers) {
        let y1 = marker.start * heightRatio;
        let y2 = (marker.end ?? marker.start) * heightRatio;

        if (y2 - y1 < minHeight) {
          let yCenter = (y1 + y2) / 2;
          if (yCenter < halfMinHeight) {
            yCenter = halfMinHeight;
          }
          if (yCenter + halfMinHeight > height) {
            yCenter = height - halfMinHeight;
          }
          y1 = yCenter - halfMinHeight;
          y2 = yCenter + halfMinHeight;
        }

        const lane = marker.lane ?? "full";
        let x = 0;
        const laneWidth = lane === "full" ? width : width / 3;
        if (lane === "center") {
          x = laneWidth;
        } else if (lane === "right") {
          x = 2 * laneWidth;
        }

        context.fillRect(x, y1, laneWidth, y2 - y1);
      }
    }

    if (this.cursorOffset >= 0) {
      const cursorY = this.cursorOffset * heightRatio;
      context.fillStyle = this.options.cursorColor;
      context.fillRect(0, cursorY, width, 2);
    }
  }
}
