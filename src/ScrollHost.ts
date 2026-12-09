export interface ScrollHost {
  getScrollTop(): number;
  getScrollLeft(): number;
  getViewportWidth(): number;
  getViewportHeight(): number;
  getScrollHeight(): number;
  scrollTo(left: number, top: number): void;
  addScrollListener(listener: () => void): { dispose(): void };
}

/** The scroll of a whole window: this page's, or another one's, such as a same-origin iframe's. */
export function createWindowScrollHost(win: Window = window): ScrollHost {
  return {
    getScrollTop: () => win.scrollY,
    getScrollLeft: () => win.scrollX,
    getViewportWidth: () => win.innerWidth,
    getViewportHeight: () => win.innerHeight,
    getScrollHeight: () => win.document.documentElement.scrollHeight,
    scrollTo: (left, top) => win.scrollTo(left, top),
    addScrollListener: (listener) => {
      win.addEventListener("scroll", listener, { passive: true });
      return { dispose: () => win.removeEventListener("scroll", listener) };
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
