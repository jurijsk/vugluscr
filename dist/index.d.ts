export declare function createElementScrollHost(element: HTMLElement): ScrollHost;

/** The scroll of a whole window: this page's, or another one's, such as a same-origin iframe's. */
export declare function createWindowScrollHost(win?: Window): ScrollHost;

declare class Disposable_2 {
    private readonly store;
    protected register<T extends Disposes>(disposable: T): T;
    dispose(): void;
}

/**
 * Teardown is structural, not nominal: anything carrying a `dispose` method can
 * be handed to a store and it gets called. Nothing has to implement — or even
 * know about — a shared interface.
 */
declare type Disposes = {
    dispose(): void;
};

/**
 * A subscription function: hand it a listener, get back something you can
 * `dispose()` to unsubscribe. Named so consumers re-exporting an emitter's
 * `event` can write the type down.
 */
declare type Event_2<T> = (listener: Listener<T>) => {
    dispose(): void;
};

declare interface INewScrollDimensions {
    width?: number;
    scrollWidth?: number;
    height?: number;
    scrollHeight?: number;
}

declare interface INewScrollPosition {
    scrollLeft?: number;
    scrollTop?: number;
}

export declare interface IScrollDimensions {
    readonly width: number;
    readonly scrollWidth: number;
    readonly height: number;
    readonly scrollHeight: number;
}

export declare interface IScrollPosition {
    readonly scrollLeft: number;
    readonly scrollTop: number;
}

declare type Listener<T> = (e: T) => void;

export declare interface MinimapOptions {
    /** Minimap pane width in pixels. */
    minimapWidth: number;
    /** Whether the viewport indicator is always visible or fades in on hover. */
    showThumb: "always" | "mouseover";
}

export declare class Scrollable extends Disposable_2 {
    private state;
    private readonly onScrollEmitter;
    readonly onScroll: Event_2<ScrollEvent>;
    constructor();
    getScrollDimensions(): IScrollDimensions;
    setScrollDimensions(dimensions: INewScrollDimensions, useRawScrollPositions: boolean): void;
    getCurrentScrollPosition(): IScrollPosition;
    setScrollPositionNow(update: INewScrollPosition): void;
    private setState;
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
export declare class Scrollbar extends Disposable_2 {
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
    readonly onLayout: Event_2<void>;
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

export declare interface ScrollbarOptions {
    /**
     * Element that owns the scroll position. Setting it puts the rail in
     * embedded mode, where it forces `overflow: auto` + `min-block-size: 0` on
     * the element so it actually clips and scrolls.
     *
     * @defaultValue the page — the rail pins to the viewport's right edge
     */
    scrollContainer?: HTMLElement;
    /**
     * Another window whose page the rail scrolls: a same-origin iframe's, with
     * the rail mounted outside it, in `container` (which then has to be given).
     * Its own scrollbar is the consumer's to hide. Not with `scrollContainer`.
     *
     * @defaultValue this page's window
     */
    scrollWindow?: Window;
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

export declare interface ScrollbarTrackOptions {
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

export declare interface ScrollEvent {
    inSmoothScrolling: boolean;
    oldWidth: number;
    oldScrollWidth: number;
    oldScrollLeft: number;
    width: number;
    scrollWidth: number;
    scrollLeft: number;
    oldHeight: number;
    oldScrollHeight: number;
    oldScrollTop: number;
    height: number;
    scrollHeight: number;
    scrollTop: number;
    widthChanged: boolean;
    scrollWidthChanged: boolean;
    scrollLeftChanged: boolean;
    heightChanged: boolean;
    scrollHeightChanged: boolean;
    scrollTopChanged: boolean;
}

export declare interface ScrollHost {
    getScrollTop(): number;
    getScrollLeft(): number;
    getViewportWidth(): number;
    getViewportHeight(): number;
    getScrollHeight(): number;
    scrollTo(left: number, top: number): void;
    addScrollListener(listener: () => void): {
        dispose(): void;
    };
}

export declare interface ScrollMarker {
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

export declare type ScrollMarkerLane = "left" | "center" | "right" | "full";

export declare class ScrollRail extends Disposable_2 {
    /**
     * The rail's root element, for a host that needs to place or measure it. The
     * write-caching wrapper it is really driven through stays internal — mutating
     * the element's geometry from outside would desynchronise that cache.
     */
    get domNode(): HTMLElement;
    private readonly node;
    private readonly options;
    private readonly scrollable;
    private readonly track;
    private readonly minimap;
    private readonly onScrollEmitter;
    readonly onScroll: Event_2<ScrollEvent>;
    constructor(options?: Partial<ScrollRailOptions>);
    get width(): number;
    getScrollDimensions(): IScrollDimensions;
    setScrollDimensions(dimensions: INewScrollDimensions, useRawScrollPositions: boolean): void;
    getCurrentScrollPosition(): IScrollPosition;
    setScrollPositionNow(update: INewScrollPosition): void;
    layout(height: number): void;
    renderNow(): void;
    setMinimapSource(element: HTMLElement): void;
    setMarkers(markers: readonly ScrollMarker[]): void;
    setCursorOffset(offset: number): void;
}

export declare interface ScrollRailOptions {
    showMinimap: boolean;
    minimap?: Partial<MinimapOptions>;
    track?: Partial<ScrollbarTrackOptions>;
}

export { }
