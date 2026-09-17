/*---------------------------------------------------------------------------------------------
 *  vugluscr — FastDomNode
 *  Adapted from VS Code's base/browser/fastDomNode.ts
 *--------------------------------------------------------------------------------------------*/

function numberAsPixels(value: number | string): string {
  if (typeof value === "number") {
    return value + "px";
  }
  return value;
}

/** Cache-based DOM property writer that avoids redundant style updates. */
export class FastDomNode<T extends HTMLElement> {
  private widthValue = "";
  private heightValue = "";
  private topValue = "";
  private leftValue = "";
  private rightValue = "";
  private classNameValue = "";

  constructor(public readonly domNode: T) {}

  public setWidth(value: number | string): void {
    const pixelValue = numberAsPixels(value);
    if (this.widthValue === pixelValue) {
      return;
    }
    this.widthValue = pixelValue;
    this.domNode.style.width = pixelValue;
  }

  public setHeight(value: number | string): void {
    const pixelValue = numberAsPixels(value);
    if (this.heightValue === pixelValue) {
      return;
    }
    this.heightValue = pixelValue;
    this.domNode.style.height = pixelValue;
  }

  public setTop(value: number | string): void {
    const pixelValue = numberAsPixels(value);
    if (this.topValue === pixelValue) {
      return;
    }
    this.topValue = pixelValue;
    this.domNode.style.top = pixelValue;
  }

  public setLeft(value: number | string): void {
    const pixelValue = numberAsPixels(value);
    if (this.leftValue === pixelValue) {
      return;
    }
    this.leftValue = pixelValue;
    this.domNode.style.left = pixelValue;
  }

  public setRight(value: number | string): void {
    const pixelValue = numberAsPixels(value);
    if (this.rightValue === pixelValue) {
      return;
    }
    this.rightValue = pixelValue;
    this.domNode.style.right = pixelValue;
  }

  public setClassName(className: string): void {
    if (this.classNameValue === className) {
      return;
    }
    this.classNameValue = className;
    this.domNode.className = className;
  }

  public toggleClassName(className: string, shouldHaveIt?: boolean): void {
    this.domNode.classList.toggle(className, shouldHaveIt);
    this.classNameValue = this.domNode.className;
  }

  public setAttribute(name: string, value: string): void {
    this.domNode.setAttribute(name, value);
  }

  public appendChild(child: FastDomNode<any>): void {
    this.domNode.appendChild(child.domNode);
  }
}

export function createFastDomNode<T extends HTMLElement>(domNode: T): FastDomNode<T> {
  return new FastDomNode(domNode);
}
