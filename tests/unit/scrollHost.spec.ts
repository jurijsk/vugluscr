import { describe, expect, it } from "vitest";

import { createWindowScrollHost } from "../../src/ScrollHost.js";

/** A stand-in for another window (an iframe's), with only what a window scroll host reads. */
function fakeWindow() {
  const listeners: (() => void)[] = [];
  const win = {
    scrollX: 0,
    scrollY: 40,
    innerWidth: 800,
    innerHeight: 600,
    document: { documentElement: { scrollHeight: 5000 } },
    scrollTo(left: number, top: number) {
      win.scrollX = left;
      win.scrollY = top;
    },
    addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      listeners.splice(listeners.indexOf(listener), 1),
  };
  return { win, listeners };
}

describe("window scroll host", () => {
  it("reads and scrolls the window it is given, not this page's", () => {
    const { win, listeners } = fakeWindow();
    const host = createWindowScrollHost(win as unknown as Window);
    expect(host.getScrollTop()).toBe(40);
    expect(host.getViewportHeight()).toBe(600);
    expect(host.getScrollHeight()).toBe(5000);
    host.scrollTo(0, 1200);
    expect(win.scrollY).toBe(1200);
    const subscription = host.addScrollListener(() => {});
    expect(listeners).toHaveLength(1);
    subscription.dispose();
    expect(listeners).toHaveLength(0);
  });
});
