import { FastDomNode } from "./FastDomNode.js";
import { Disposable } from "./lifecycle.js";
import { type MinimapOptions } from "./Minimap.js";
import { type INewScrollDimensions, type INewScrollPosition, type IScrollDimensions, type IScrollPosition, type ScrollEvent } from "./Scrollable.js";
import { type ScrollMarker, type ScrollbarTrackOptions } from "./ScrollbarTrack.js";
export type { ScrollMarker, ScrollMarkerLane } from "./ScrollbarTrack.js";
export interface ScrollRailOptions {
    showMinimap: boolean;
    minimap?: Partial<MinimapOptions>;
    track?: Partial<ScrollbarTrackOptions>;
}
export declare class ScrollRail extends Disposable {
    readonly domNode: FastDomNode<HTMLElement>;
    private readonly options;
    private readonly scrollable;
    private readonly track;
    private readonly minimap;
    private readonly onScrollEmitter;
    readonly onScroll: import("./lifecycle.js").Event<ScrollEvent>;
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
