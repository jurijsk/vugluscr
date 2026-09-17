export { Scrollbar, type ScrollbarOptions } from "./Scrollbar.js";

export type { ScrollMarker, ScrollMarkerLane, ScrollbarTrackOptions } from "./ScrollbarTrack.js";
export type { MinimapOptions } from "./Minimap.js";

/**
 * The rail without the mount layer — for a host that already owns its scroll
 * state and only wants the rendered widget. `Scrollbar` is this plus the
 * DOM/scroll-source plumbing.
 */
export { ScrollRail, type ScrollRailOptions } from "./ScrollRail.js";
export {
  Scrollable,
  type IScrollDimensions,
  type IScrollPosition,
  type ScrollEvent,
} from "./Scrollable.js";
export { createElementScrollHost, createWindowScrollHost, type ScrollHost } from "./ScrollHost.js";

/**
 * Teardown is structural: anything with a `dispose()` method can be registered
 * with a store, and every subscription returns one. There is no interface to
 * implement.
 */
export { Disposable, DisposableStore, Emitter, type Event, type Listener } from "./lifecycle.js";
export { createFastDomNode, FastDomNode } from "./FastDomNode.js";
