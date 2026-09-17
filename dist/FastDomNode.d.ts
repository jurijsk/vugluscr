/** Cache-based DOM property writer that avoids redundant style updates. */
export declare class FastDomNode<T extends HTMLElement> {
    readonly domNode: T;
    private widthValue;
    private heightValue;
    private topValue;
    private leftValue;
    private rightValue;
    private classNameValue;
    constructor(domNode: T);
    setWidth(value: number | string): void;
    setHeight(value: number | string): void;
    setTop(value: number | string): void;
    setLeft(value: number | string): void;
    setRight(value: number | string): void;
    setClassName(className: string): void;
    toggleClassName(className: string, shouldHaveIt?: boolean): void;
    setAttribute(name: string, value: string): void;
    appendChild(child: FastDomNode<any>): void;
}
export declare function createFastDomNode<T extends HTMLElement>(domNode: T): FastDomNode<T>;
