/* Entry for the vanilla `<script>` build. The global is the library name, not
 * the class: a bare `Scrollbar` global would be an easy collision on someone
 * else's page, so a plain script writes `new Vugluscr.Scrollbar()` while the
 * class keeps the same name it has for a bundler consumer.
 *
 * The theme is bundled in here — a plain page gets the stock look from one
 * <script> with no stylesheet to remember. Structure is injected by the library
 * itself, so it needs no import on any path. */
import "./theme.css";

export { Scrollbar, type ScrollbarOptions } from "./Scrollbar.js";
export type { ScrollMarker, ScrollMarkerLane } from "./ScrollbarTrack.js";
