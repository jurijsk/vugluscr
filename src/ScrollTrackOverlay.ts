/*---------------------------------------------------------------------------------------------
 *  vugluscr — Base class for scroll track overlays (minimap, overview ruler)
 *  Unified behavior: click anywhere to scroll, continue dragging without lifting
 *--------------------------------------------------------------------------------------------*/

import { Disposable } from "./lifecycle.js";
import { createFastDomNode, FastDomNode } from "./FastDomNode.js";
import { Scrollable } from "./Scrollable.js";

export abstract class ScrollTrackOverlay extends Disposable {
  protected readonly scrollable: Scrollable;
  public readonly domNode: FastDomNode<HTMLElement>;
  protected readonly surfaceElement: HTMLCanvasElement | SVGSVGElement;
  protected readonly thumb: FastDomNode<HTMLElement>;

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

    this.domNode = createFastDomNode(document.createElement("div"));
    this.domNode.setClassName(className);
    this.domNode.setWidth(width);
    if (ariaHidden) {
      this.domNode.domNode.setAttribute("aria-hidden", "true");
    }

    this.domNode.domNode.appendChild(this.surfaceElement);

    this.thumb = createFastDomNode(document.createElement("div"));
    this.thumb.setClassName(this.getThumbClassName());
    this.domNode.appendChild(this.thumb);

    this.surfaceElement.addEventListener("pointerdown", (event) =>
      this.onSurfacePointerDown(event as PointerEvent),
    );

    this.thumb.domNode.addEventListener("pointerdown", (event) => this.onThumbPointerDown(event));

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

  /** Unified surface click handler */
  protected onSurfacePointerDown(event: PointerEvent): void {
    event.preventDefault();

    const surfaceRect = this.surfaceElement.getBoundingClientRect();
    const clickY = event.clientY - surfaceRect.top;
    const heightRatio = this.getHeightRatio();
    const dimensions = this.scrollable.getScrollDimensions();

    // Jump to clicked position (center viewport on click)
    const scrollTop = clickY / heightRatio - dimensions.height / 2;
    this.scrollable.setScrollPositionNow({ scrollTop });

    // Immediately start dragging from this position
    this.startDrag(event, clickY);
  }

  /** Unified thumb drag handler */
  protected onThumbPointerDown(event: PointerEvent): void {
    event.preventDefault();
    event.stopPropagation();

    const surfaceRect = this.surfaceElement.getBoundingClientRect();
    const pointerY = event.clientY - surfaceRect.top;

    this.startDrag(event, pointerY);
  }

  /** Start a unified drag operation */
  private startDrag(event: PointerEvent, startY: number): void {
    this.isDragging = true;

    const dragStartScrollTop = this.scrollable.getCurrentScrollPosition().scrollTop;
    const heightRatio = this.getHeightRatio();

    this.thumb.toggleClassName("active", true);
    this.thumb.domNode.setPointerCapture(event.pointerId);

    const onMove = (moveEvent: PointerEvent) => {
      if (!this.isDragging) {
        return;
      }
      const surfaceRect = this.surfaceElement.getBoundingClientRect();
      const currentY = moveEvent.clientY - surfaceRect.top;
      const delta = currentY - startY;
      this.scrollable.setScrollPositionNow({
        scrollTop: dragStartScrollTop + delta / heightRatio,
      });
    };

    const onUp = () => {
      this.isDragging = false;
      this.thumb.toggleClassName("active", false);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
    };

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
  }

  protected updateThumb(): void {
    const scrollPosition = this.scrollable.getCurrentScrollPosition();
    const dimensions = this.scrollable.getScrollDimensions();
    if (dimensions.scrollHeight <= 0) {
      return;
    }

    const heightRatio = this.viewportHeight / dimensions.scrollHeight;
    const thumbTop = scrollPosition.scrollTop * heightRatio;
    const thumbHeight = Math.max(20, dimensions.height * heightRatio);

    this.thumb.setTop(thumbTop);
    this.thumb.setHeight(thumbHeight);
  }

  protected getHeightRatio(): number {
    const dimensions = this.scrollable.getScrollDimensions();
    return dimensions.scrollHeight > 0 ? this.viewportHeight / dimensions.scrollHeight : 1;
  }
}
