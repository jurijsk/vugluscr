/*---------------------------------------------------------------------------------------------
 *  vugluscr — Minimap
 *  Canvas-rendered document overview, adapted from VS Code's minimap
 *--------------------------------------------------------------------------------------------*/

import { ScrollTrackOverlay } from "./ScrollTrackOverlay.js";
import { Scrollable } from "./Scrollable.js";
import { blockTagClassNames, terminalTagClassNames } from "./minimapTagMaps.js";

export interface MinimapOptions {
  /** Minimap pane width in pixels. */
  minimapWidth: number;
  /** Whether the viewport indicator is always visible or fades in on hover. */
  showThumb: "always" | "mouseover";
}

const DEFAULT_OPTIONS: MinimapOptions = {
  minimapWidth: 120,
  showThumb: "mouseover",
};

export class Minimap extends ScrollTrackOverlay {
  private static readonly svgNamespace = "http://www.w3.org/2000/svg";

  private readonly svg: SVGSVGElement;
  private readonly options: MinimapOptions;
  private sourceElement: HTMLElement | null = null;

  constructor(scrollable: Scrollable, options?: Partial<MinimapOptions>) {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const svg = document.createElementNS(Minimap.svgNamespace, "svg");
    svg.setAttribute("preserveAspectRatio", "none");
    super(scrollable, "minimap", opts.minimapWidth, svg, false);
    this.svg = svg;
    this.options = opts;

    // `showThumb` decides *when* the viewport indicator shows, so the library
    // owns it rather than a `:hover` rule in a stylesheet a consumer restyles
    // — overriding the theme changes how the indicator looks, never whether
    // it appears. The theme renders the `visible` class this sets.
    if (this.options.showThumb === "always") {
      this.thumb.toggleClassName("visible", true);
    } else {
      const showThumb = () => this.thumb.toggleClassName("visible", true);
      const hideThumb = () => this.thumb.toggleClassName("visible", false);
      this.domNode.domNode.addEventListener("pointerenter", showThumb);
      this.domNode.domNode.addEventListener("pointerleave", hideThumb);
      this.register({
        dispose: () => {
          this.domNode.domNode.removeEventListener("pointerenter", showThumb);
          this.domNode.domNode.removeEventListener("pointerleave", hideThumb);
        },
      });
    }
  }

  protected getThumbClassName(): string {
    return "thumb";
  }

  public get width(): number {
    return this.options.minimapWidth;
  }

  public setSourceElement(element: HTMLElement): void {
    this.sourceElement = element;
  }

  protected renderSurface(): void {
    const width = this.options.minimapWidth;
    const height = this.viewportHeight;
    const scrollHeight = this.scrollable.getScrollDimensions().scrollHeight;

    this.svg.setAttribute("width", String(width));
    this.svg.setAttribute("height", String(height));
    this.svg.setAttribute("viewBox", `0 0 ${width} ${Math.max(1, scrollHeight)}`);
    this.svg.style.width = width + "px";
    this.svg.style.height = height + "px";
    this.svg.replaceChildren();

    if (!this.sourceElement || scrollHeight <= 0) {
      return;
    }

    const articleRect = this.sourceElement.getBoundingClientRect();
    const structure = this.buildNodeGroup(this.sourceElement, articleRect, 0);
    if (structure) {
      this.svg.appendChild(structure);
    }
  }

  private buildNodeGroup(
    element: HTMLElement,
    articleRect: DOMRect,
    depth: number,
  ): SVGElement | null {
    const terminalClassName = terminalTagClassNames.get(element.tagName);
    const blockClassName = blockTagClassNames.get(element.tagName);
    const includeSelf =
      depth === 0 ||
      typeof terminalClassName !== "undefined" ||
      typeof blockClassName !== "undefined";
    if (!includeSelf) {
      const passthroughGroup = this.createSvgElement("g");
      for (const child of Array.from(element.children)) {
        if (!(child instanceof HTMLElement)) {
          continue;
        }
        const childGroup = this.buildNodeGroup(child, articleRect, depth);
        if (childGroup) {
          passthroughGroup.appendChild(childGroup);
        }
      }
      return passthroughGroup.childNodes.length > 0 ? passthroughGroup : null;
    }

    const className = terminalClassName ?? blockClassName ?? "unknown";

    const rect = element.getBoundingClientRect();
    const y = Math.max(0, rect.top - articleRect.top);
    const height = Math.max(1.5, rect.height);
    const inset = Math.min(this.options.minimapWidth - 6, depth * 6 + 2);
    const width = Math.max(4, this.options.minimapWidth - inset - 2);

    if (typeof terminalClassName !== "undefined") {
      return this.createNodeRect(element, className, inset, y, width, height, depth);
    }

    const group = this.createSvgElement("g");
    group.setAttribute("class", className);
    group.setAttribute("data-node-name", element.tagName);
    group.setAttribute("data-depth", String(depth));
    group.appendChild(this.createNodeRect(element, className, inset, y, width, height, depth));

    for (const child of Array.from(element.children)) {
      if (!(child instanceof HTMLElement)) {
        continue;
      }
      const childGroup = this.buildNodeGroup(child, articleRect, depth + 1);
      if (childGroup) {
        group.appendChild(childGroup);
      }
    }

    return group;
  }

  private createSvgElement<K extends keyof SVGElementTagNameMap>(
    tagName: K,
  ): SVGElementTagNameMap[K] {
    return document.createElementNS(Minimap.svgNamespace, tagName);
  }

  private createNodeRect(
    element: HTMLElement,
    className: string,
    inset: number,
    y: number,
    width: number,
    height: number,
    depth: number,
  ): SVGRectElement {
    const shape = this.createSvgElement("rect");
    shape.setAttribute("class", className);
    shape.setAttribute("data-depth", String(depth));
    shape.setAttribute("x", String(inset));
    shape.setAttribute("y", String(y));
    shape.setAttribute("width", String(width));
    shape.setAttribute("height", String(height));
    shape.setAttribute("rx", "1");
    return shape;
  }
}
