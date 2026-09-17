import { Disposable } from "./lifecycle.js";
import type { MinimapOptions } from "./Minimap.js";
import type { ScrollMarker, ScrollbarTrackOptions } from "./ScrollbarTrack.js";
export interface ScrollbarOptions {
    /**
     * Element that owns the scroll position. Setting it puts the rail in
     * embedded mode, where it forces `overflow: auto` + `min-block-size: 0` on
     * the element so it actually clips and scrolls.
     *
     * @defaultValue the page — the rail pins to the viewport's right edge
     */
    scrollContainer?: HTMLElement;
    /**
     * Wrapper the rail mounts into. In embedded mode it becomes the positioning
     * context for the absolute overlay, and is set to `position: relative` when
     * it is otherwise `static`.
     *
     * @defaultValue `scrollContainer`'s parent, or `document.body` in page mode
     */
    container?: HTMLElement;
    /**
     * The content the rail describes: the minimap's source, and the origin that
     * marker offsets are measured from. Must be a descendant of
     * `scrollContainer` — the content that moves with scrolling, not the
     * scroller itself.
     *
     * @defaultValue the scroller's first element child, or `document.body` in page mode
     */
    contentElement?: HTMLElement;
    /**
     * Draw the minimap pane beside the track.
     *
     * @defaultValue `true`
     */
    showMinimap?: boolean;
    /**
     * Hide the rail while the content fits its viewport, and while the document
     * is fullscreen. Hiding also releases the gutter the rail reserves via the
     * container's `padding-right`, so the content reflows into the space.
     *
     * Turn it off when the surrounding layout reserves that gutter itself and
     * would be left with a blank stripe, or would shift as the rail comes and
     * goes.
     *
     * @defaultValue `true`
     */
    autoHide?: boolean;
    /** Minimap sizing and thumb behaviour. */
    minimap?: Partial<MinimapOptions>;
    /** Track width, cursor colour, and the minimum height a marker is clamped to. */
    track?: Partial<ScrollbarTrackOptions>;
}
/**
 * A custom scrollbar — track with markers, optional minimap — mounted over one
 * scroll source.
 *
 * `new Scrollbar()` with no arguments takes over the page. Pass `scrollContainer`
 * to drive an inner scroller instead; several instances can coexist, one per
 * scroller.
 *
 * The rail never searches the DOM for what to mark. Markers are pushed in with
 * `setMarkers`, in pixel offsets down `contentElement`. Subscribe to `onLayout`
 * to recompute them whenever geometry changes.
 */
export declare class Scrollbar extends Disposable {
    private readonly container;
    private readonly contentElement;
    private readonly scrollHost;
    private readonly navigationLayer;
    private readonly rail;
    private readonly autoHide;
    private readonly onLayoutEmitter;
    /**
     * Fires after each layout pass, once geometry has settled — where a consumer
     * recomputes marker offsets that depend on element positions.
     *
     * Returns something with a `dispose()` method; call it to unsubscribe.
     */
    readonly onLayout: import("./lifecycle.js").Event<void>;
    private viewportHeight;
    private contentWidth;
    private hidden;
    /**
     * Loop guard: while syncing native scroll into the scrollbar, suppress the
     * scrollbar's `onScroll` so it doesn't scroll native back and ping-pong.
     */
    private nativeScrollActive;
    constructor(options?: ScrollbarOptions);
    /**
     * Draw these markers on the track, replacing whatever was there. Offsets are
     * in pixels down `contentElement`, so they have to be recomputed whenever
     * geometry changes — see {@link onLayout}.
     */
    setMarkers(markers: readonly ScrollMarker[]): void;
    /**
     * Position a current-position indicator on the track.
     *
     * @param offset Pixels down `contentElement`; negative hides the indicator.
     */
    setCursorOffset(offset: number): void;
    /** Total width the rail occupies — track plus minimap. */
    get width(): number;
    /**
     * Set an inline style property on an element and register a disposer that
     * restores its previous inline value (empty → removed). Lets the rail own
     * the layout its mechanism requires without permanently mutating consumer
     * DOM.
     */
    private forceStyle;
    private setHidden;
    private layout;
}
