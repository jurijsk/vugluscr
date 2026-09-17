export interface ScrollHost {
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
export declare function createWindowScrollHost(): ScrollHost;
export declare function createElementScrollHost(element: HTMLElement): ScrollHost;
