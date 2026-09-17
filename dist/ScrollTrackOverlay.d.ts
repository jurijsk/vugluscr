import { Disposable } from "./lifecycle.js";
import { FastDomNode } from "./FastDomNode.js";
import { Scrollable } from "./Scrollable.js";
export declare abstract class ScrollTrackOverlay extends Disposable {
    protected readonly scrollable: Scrollable;
    readonly domNode: FastDomNode<HTMLElement>;
    protected readonly surfaceElement: HTMLCanvasElement | SVGSVGElement;
    protected readonly thumb: FastDomNode<HTMLElement>;
    protected viewportHeight: number;
    protected isDragging: boolean;
    constructor(scrollable: Scrollable, className: string, width: number, surfaceElement: HTMLCanvasElement | SVGSVGElement, ariaHidden?: boolean);
    /** Subclasses must provide their thumb class name */
    protected abstract getThumbClassName(): string;
    /** Subclasses must implement surface rendering */
    protected abstract renderSurface(): void;
    /** Handle native scroll updates */
    protected onScroll(): void;
    layout(height: number): void;
    renderNow(): void;
    /** Unified surface click handler */
    protected onSurfacePointerDown(event: PointerEvent): void;
    /** Unified thumb drag handler */
    protected onThumbPointerDown(event: PointerEvent): void;
    /** Start a unified drag operation */
    private startDrag;
    protected updateThumb(): void;
    protected getHeightRatio(): number;
}
