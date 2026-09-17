export interface ScrollHost {
  getScrollTop(): number;
  getScrollLeft(): number;
  getViewportWidth(): number;
  getViewportHeight(): number;
  getScrollHeight(): number;
  scrollTo(left: number, top: number): void;
  addScrollListener(listener: () => void): { dispose(): void };
}

export function createWindowScrollHost(): ScrollHost {
  return {
    getScrollTop: () => window.scrollY,
    getScrollLeft: () => window.scrollX,
    getViewportWidth: () => window.innerWidth,
    getViewportHeight: () => window.innerHeight,
    getScrollHeight: () => document.documentElement.scrollHeight,
    scrollTo: (left, top) => window.scrollTo(left, top),
    addScrollListener: (listener) => {
      window.addEventListener("scroll", listener, { passive: true });
      return { dispose: () => window.removeEventListener("scroll", listener) };
    },
  };
}

export function createElementScrollHost(element: HTMLElement): ScrollHost {
  return {
    getScrollTop: () => element.scrollTop,
    getScrollLeft: () => element.scrollLeft,
    getViewportWidth: () => element.clientWidth,
    getViewportHeight: () => element.clientHeight,
    getScrollHeight: () => element.scrollHeight,
    scrollTo: (left, top) => element.scrollTo(left, top),
    addScrollListener: (listener) => {
      element.addEventListener("scroll", listener, { passive: true });
      return { dispose: () => element.removeEventListener("scroll", listener) };
    },
  };
}
