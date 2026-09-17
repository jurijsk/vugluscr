/**
 * The public surface. Everything exported here is covered by semver; the
 * lifecycle stores, event emitters and the write-caching DOM wrapper that the
 * rail is built on are deliberately not — teardown reaches a consumer as the
 * `dispose()` method on whatever it was handed, never as a type to implement.
 */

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
