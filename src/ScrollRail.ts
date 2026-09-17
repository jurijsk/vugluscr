/*---------------------------------------------------------------------------------------------
 *  vugluscr — ScrollRail
 *  The rendered rail: owns scroll state, the marker track, and the optional minimap
 *--------------------------------------------------------------------------------------------*/

import { createCachedDomNode, CachedDomNode } from "./CachedDomNode.js";
import { Disposable, Emitter } from "./lifecycle.js";
import { Minimap, type MinimapOptions } from "./Minimap.js";
import {
  Scrollable,
  type INewScrollDimensions,
  type INewScrollPosition,
  type IScrollDimensions,
  type IScrollPosition,
  type ScrollEvent,
} from "./Scrollable.js";
import { ScrollbarTrack, type ScrollMarker, type ScrollbarTrackOptions } from "./ScrollbarTrack.js";
import { injectStructureStyles } from "./structure.js";

export type { ScrollMarker, ScrollMarkerLane } from "./ScrollbarTrack.js";

export interface ScrollRailOptions {
  showMinimap: boolean;
  minimap?: Partial<MinimapOptions>;
  track?: Partial<ScrollbarTrackOptions>;
}

const DEFAULT_OPTIONS: ScrollRailOptions = {
  showMinimap: true,
};

export class ScrollRail extends Disposable {
  /**
   * The rail's root element, for a host that needs to place or measure it. The
   * write-caching wrapper it is really driven through stays internal — mutating
   * the element's geometry from outside would desynchronise that cache.
   */
  public get domNode(): HTMLElement {
    return this.node.domNode;
  }

  private readonly node: CachedDomNode<HTMLElement>;
  private readonly options: ScrollRailOptions;
  private readonly scrollable: Scrollable;
  private readonly track: ScrollbarTrack;
  private readonly minimap: Minimap | null;
  private readonly onScrollEmitter = this.register(new Emitter<ScrollEvent>());

  public readonly onScroll = this.onScrollEmitter.event;

  constructor(options?: Partial<ScrollRailOptions>) {
    super();
    injectStructureStyles();
    this.options = { ...DEFAULT_OPTIONS, ...options };

    this.scrollable = this.register(new Scrollable());

    this.node = createCachedDomNode(document.createElement("div"));
    this.node.setClassName("scrollbar");

    this.minimap = this.options.showMinimap
      ? this.register(new Minimap(this.scrollable, this.options.minimap))
      : null;
    if (this.minimap) {
      this.node.appendChild(this.minimap.domNode);
    }

    this.track = this.register(new ScrollbarTrack(this.scrollable, this.options.track));
    this.node.appendChild(this.track.domNode);

    this.register(
      this.scrollable.onScroll((event) => {
        this.onScrollEmitter.fire(event);
      }),
    );
  }

  public get width(): number {
    return this.track.width + (this.minimap?.width ?? 0);
  }

  public getScrollDimensions(): IScrollDimensions {
    return this.scrollable.getScrollDimensions();
  }

  public setScrollDimensions(
    dimensions: INewScrollDimensions,
    useRawScrollPositions: boolean,
  ): void {
    this.scrollable.setScrollDimensions(dimensions, useRawScrollPositions);
  }

  public getCurrentScrollPosition(): IScrollPosition {
    return this.scrollable.getCurrentScrollPosition();
  }

  public setScrollPositionNow(update: INewScrollPosition): void {
    this.scrollable.setScrollPositionNow(update);
  }

  public layout(height: number): void {
    this.node.setHeight(height);
    this.minimap?.layout(height);
    this.track.layout(height);
  }

  public renderNow(): void {
    this.minimap?.renderNow();
    this.track.renderNow();
  }

  public setMinimapSource(element: HTMLElement): void {
    this.minimap?.setSourceElement(element);
  }

  public setMarkers(markers: readonly ScrollMarker[]): void {
    this.track.setMarkers(markers);
  }

  public setCursorOffset(offset: number): void {
    this.track.setCursorOffset(offset);
  }
}
