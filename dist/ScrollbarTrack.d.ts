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
export declare class ScrollbarTrack extends ScrollTrackOverlay {
    private readonly canvas;
    private readonly options;
    private markers;
    private cursorOffset;
    constructor(scrollable: Scrollable, options?: Partial<ScrollbarTrackOptions>);
    protected getThumbClassName(): string;
    get width(): number;
    setMarkers(markers: readonly ScrollMarker[]): void;
    /** Pixel offset of the caret / current-position indicator; negative hides it. */
    setCursorOffset(offset: number): void;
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
    private readMarkerStyling;
    protected renderSurface(): void;
}
