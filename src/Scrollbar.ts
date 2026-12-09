/*---------------------------------------------------------------------------------------------
 *  vugluscr — Scrollbar
 *  Mounts a ScrollRail over a scroll source and keeps the two in sync
 *--------------------------------------------------------------------------------------------*/

import { createCachedDomNode, CachedDomNode } from "./CachedDomNode.js";
import { Disposable, Emitter } from "./lifecycle.js";
import type { MinimapOptions } from "./Minimap.js";
import { ScrollRail } from "./ScrollRail.js";
import type { ScrollMarker, ScrollbarTrackOptions } from "./ScrollbarTrack.js";
import { createElementScrollHost, createWindowScrollHost, type ScrollHost } from "./ScrollHost.js";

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
export class Scrollbar extends Disposable {
  private readonly container: HTMLElement;
  private readonly contentElement: HTMLElement;
  private readonly scrollHost: ScrollHost;
  private readonly navigationLayer: CachedDomNode<HTMLElement>;
  private readonly rail: ScrollRail;
  private readonly autoHide: boolean;

  private readonly onLayoutEmitter = this.register(new Emitter<void>());
  /**
   * Fires after each layout pass, once geometry has settled — where a consumer
   * recomputes marker offsets that depend on element positions.
   *
   * Returns something with a `dispose()` method; call it to unsubscribe.
   */
  public readonly onLayout = this.onLayoutEmitter.event;

  private viewportHeight = 0;
  private contentWidth = 0;
  private hidden = false;
  /**
   * Loop guard: while syncing native scroll into the scrollbar, suppress the
   * scrollbar's `onScroll` so it doesn't scroll native back and ping-pong.
   */
  private nativeScrollActive = false;

  constructor(options: ScrollbarOptions = {}) {
    super();

    const scrollContainer = options.scrollContainer;
    const scrollWindow = options.scrollWindow;
    if (scrollWindow && (scrollContainer || !options.container)) {
      throw new Error("vugluscr: scrollWindow takes a container, and no scrollContainer");
    }
    this.autoHide = options.autoHide ?? true;
    this.scrollHost = scrollContainer
      ? createElementScrollHost(scrollContainer)
      : createWindowScrollHost(scrollWindow);

    this.container =
      options.container ?? (scrollContainer?.parentElement as HTMLElement) ?? document.body;
    this.contentElement =
      options.contentElement ??
      (scrollContainer?.firstElementChild as HTMLElement) ??
      scrollWindow?.document.body ??
      document.body;

    if (scrollWindow) {
      // The rail is laid over the other window's right edge, in the
      // container that holds it: the container must be a positioning context.
      if (getComputedStyle(this.container).position === "static") {
        this.forceStyle(this.container, "position", "relative");
      }
    } else if (scrollContainer) {
      // Apply the layout the rail structurally depends on to the elements
      // it's handed, so a consumer doesn't have to know (or remember) to
      // style them: the container must be a positioning context for the
      // absolute overlay, and the scroller must actually clip + scroll.
      // Set inline and reverted on dispose. `position` is only touched
      // when it's still `static`, so an already-positioned container is
      // left alone.
      if (getComputedStyle(this.container).position === "static") {
        this.forceStyle(this.container, "position", "relative");
      }
      this.forceStyle(scrollContainer, "overflow", "auto");
      this.forceStyle(scrollContainer, "min-block-size", "0");

      scrollContainer.classList.add("vugluscr_embedded");
      this.register({ dispose: () => scrollContainer.classList.remove("vugluscr_embedded") });
    } else {
      document.documentElement.classList.add("vugluscr_active");
      this.register({
        dispose: () => document.documentElement.classList.remove("vugluscr_active"),
      });
    }

    // The rail reserves its own width by padding the container; restore
    // whatever was there so dispose leaves the consumer's layout untouched.
    const previousPaddingRight = this.container.style.paddingRight;
    this.register({
      dispose: () => {
        if (previousPaddingRight) this.container.style.paddingRight = previousPaddingRight;
        else this.container.style.removeProperty("padding-right");
      },
    });

    this.navigationLayer = createCachedDomNode(document.createElement("div"));
    // `.is_embedded` switches the overlay from page-mode (rail viewport-fixed)
    // to embedded-mode (rail pinned to the container). See vugluscr.css.
    this.navigationLayer.setClassName(scrollContainer || scrollWindow ? "vugluscr is_embedded" : "vugluscr");
    this.container.appendChild(this.navigationLayer.domNode);
    this.register({ dispose: () => this.navigationLayer.domNode.remove() });

    this.rail = this.register(
      new ScrollRail({
        showMinimap: options.showMinimap ?? true,
        minimap: { showThumb: "mouseover", ...options.minimap },
        track: options.track,
      }),
    );
    this.rail.setMinimapSource(this.contentElement);
    this.navigationLayer.domNode.appendChild(this.rail.domNode);

    const onNativeScroll = () => {
      this.nativeScrollActive = true;
      this.rail.setScrollPositionNow({
        scrollTop: this.scrollHost.getScrollTop(),
        scrollLeft: this.scrollHost.getScrollLeft(),
      });
      this.nativeScrollActive = false;
    };
    this.register(this.scrollHost.addScrollListener(onNativeScroll));

    this.register(
      this.rail.onScroll(() => {
        if (this.nativeScrollActive) return;
        const position = this.rail.getCurrentScrollPosition();
        this.scrollHost.scrollTo(position.scrollLeft, position.scrollTop);
      }),
    );

    // Forward wheel events on the overlay's children (minimap, track, thumb)
    // to the scroll host. The overlay's children opt into pointer-events
    // with `pointer-events: auto` so they can be clicked/dragged — that also
    // means wheel events land on them. They are a DOM sibling of the scroll
    // container, so the browser's natural scroll chaining can't reach the
    // scroller from there; forward the delta explicitly.
    const railElement = this.rail.domNode;
    const onRailWheel = (event: WheelEvent) => {
      if (event.deltaY === 0 && event.deltaX === 0) return;
      const linePx = 16;
      const dyPx =
        event.deltaMode === 1
          ? event.deltaY * linePx
          : event.deltaMode === 2
            ? event.deltaY * this.scrollHost.getViewportHeight()
            : event.deltaY;
      const dxPx =
        event.deltaMode === 1
          ? event.deltaX * linePx
          : event.deltaMode === 2
            ? event.deltaX * this.scrollHost.getViewportWidth()
            : event.deltaX;
      this.scrollHost.scrollTo(
        this.scrollHost.getScrollLeft() + dxPx,
        this.scrollHost.getScrollTop() + dyPx,
      );
      event.preventDefault();
    };
    railElement.addEventListener("wheel", onRailWheel, { passive: false });
    this.register({
      dispose: () => railElement.removeEventListener("wheel", onRailWheel),
    });

    const resizeObserver = new ResizeObserver(() => this.layout());
    resizeObserver.observe(this.container);
    // The content is observed as well as the container: a scroller with a
    // fixed height doesn't change size when its content grows or shrinks,
    // so watching only the container would miss exactly the transition
    // auto-hide exists for.
    if (this.contentElement !== this.container) {
      resizeObserver.observe(this.contentElement);
    }
    this.register({ dispose: () => resizeObserver.disconnect() });

    // Fullscreen swaps the viewport out from under the rail without resizing
    // the observed container, so it needs its own trigger.
    const onFullscreenChange = () => this.layout();
    document.addEventListener("fullscreenchange", onFullscreenChange);
    this.register({
      dispose: () => document.removeEventListener("fullscreenchange", onFullscreenChange),
    });

    this.rail.setMarkers([]);
    this.rail.setCursorOffset(-1);

    // PERF: coalesce per-image layout() calls. Scheduling a full layout on
    // every <img> load means a document with ~50 images pays ~50 synchronous
    // layout passes as they arrive. Coalesce into one rAF per frame so a
    // burst of image loads costs one layout.
    const images = this.contentElement.querySelectorAll("img");
    let pendingLayoutFrame: number | null = null;
    const scheduleLayout = () => {
      if (pendingLayoutFrame !== null) return;
      pendingLayoutFrame = requestAnimationFrame(() => {
        pendingLayoutFrame = null;
        this.layout();
      });
    };
    for (const img of images) {
      img.addEventListener("load", scheduleLayout, { once: true });
    }
    this.register({
      dispose: () => {
        if (pendingLayoutFrame !== null) cancelAnimationFrame(pendingLayoutFrame);
      },
    });

    requestAnimationFrame(() => this.layout());
  }

  /**
   * Draw these markers on the track, replacing whatever was there. Offsets are
   * in pixels down `contentElement`, so they have to be recomputed whenever
   * geometry changes — see {@link onLayout}.
   */
  public setMarkers(markers: readonly ScrollMarker[]): void {
    this.rail.setMarkers(markers);
    this.rail.renderNow();
  }

  /**
   * Position a current-position indicator on the track.
   *
   * @param offset Pixels down `contentElement`; negative hides the indicator.
   */
  public setCursorOffset(offset: number): void {
    this.rail.setCursorOffset(offset);
    this.rail.renderNow();
  }

  /** Total width the rail occupies — track plus minimap. */
  public get width(): number {
    return this.rail.width;
  }

  /**
   * Set an inline style property on an element and register a disposer that
   * restores its previous inline value (empty → removed). Lets the rail own
   * the layout its mechanism requires without permanently mutating consumer
   * DOM.
   */
  private forceStyle(element: HTMLElement, property: string, value: string): void {
    const previous = element.style.getPropertyValue(property);
    element.style.setProperty(property, value);
    this.register({
      dispose: () => {
        if (previous) element.style.setProperty(property, previous);
        else element.style.removeProperty(property);
      },
    });
  }

  private setHidden(hidden: boolean): void {
    if (hidden === this.hidden) return;
    this.hidden = hidden;
    this.navigationLayer.domNode.hidden = hidden;
    // Release the reserved gutter along with the rail, or the content keeps
    // a blank stripe where an invisible scrollbar would be.
    if (hidden) this.container.style.removeProperty("padding-right");
    else this.container.style.paddingRight = this.rail.width + "px";
  }

  private layout(): void {
    const scrollHeight = this.scrollHost.getScrollHeight();
    const viewportHeight = this.scrollHost.getViewportHeight();

    if (this.autoHide && (document.fullscreenElement !== null || scrollHeight <= viewportHeight)) {
      this.setHidden(true);
      this.onLayoutEmitter.fire();
      return;
    }
    this.setHidden(false);

    this.nativeScrollActive = true;
    this.viewportHeight = viewportHeight;
    this.contentWidth = Math.max(0, this.scrollHost.getViewportWidth() - this.rail.width);
    this.container.style.paddingRight = this.rail.width + "px";

    const scrollWidth = Math.max(this.contentWidth, this.contentElement.scrollWidth);

    this.rail.setScrollDimensions(
      {
        width: this.contentWidth,
        height: this.viewportHeight,
        scrollWidth,
        scrollHeight,
      },
      true,
    );

    this.rail.setScrollPositionNow({
      scrollTop: this.scrollHost.getScrollTop(),
      scrollLeft: this.scrollHost.getScrollLeft(),
    });

    this.rail.layout(this.viewportHeight);
    this.nativeScrollActive = false;

    this.onLayoutEmitter.fire();
  }
}
