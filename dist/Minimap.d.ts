import { ScrollTrackOverlay } from "./ScrollTrackOverlay.js";
import { Scrollable } from "./Scrollable.js";
export interface MinimapOptions {
    /** Minimap pane width in pixels. */
    minimapWidth: number;
    /** Whether the viewport indicator is always visible or fades in on hover. */
    showThumb: "always" | "mouseover";
}
export declare class Minimap extends ScrollTrackOverlay {
    private static readonly svgNamespace;
    private readonly svg;
    private readonly options;
    private sourceElement;
    constructor(scrollable: Scrollable, options?: Partial<MinimapOptions>);
    protected getThumbClassName(): string;
    get width(): number;
    setSourceElement(element: HTMLElement): void;
    protected renderSurface(): void;
    private buildNodeGroup;
    private createSvgElement;
    private createNodeRect;
}
