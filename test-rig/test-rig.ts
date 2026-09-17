import { Scrollbar, type ScrollMarker } from "vugluscr";
import "../src/theme.css";

/* Exercises both mount modes at once: the page itself, and an inner scroller
 * on the same page. Markers are recomputed from live geometry on every layout,
 * which is what a real consumer does — the library never searches the DOM. */

const panel = document.getElementById("panel") as HTMLElement;
const panelContent = document.getElementById("panelContent") as HTMLElement;
const pageContent = document.querySelector(".page-copy") as HTMLElement;
const status = document.getElementById("status") as HTMLElement;

const pageScrollbar = new Scrollbar({ contentElement: pageContent });
const panelScrollbar = new Scrollbar({
  scrollContainer: panel,
  container: panel.parentElement!,
  contentElement: panelContent,
});

let marking = false;

function markersFor(root: HTMLElement): ScrollMarker[] {
  const rootTop = root.getBoundingClientRect().top;
  return Array.from(root.querySelectorAll("mark")).map((element) => {
    const rect = element.getBoundingClientRect();
    return {
      start: rect.top - rootTop,
      end: rect.bottom - rootTop,
      color: "rgba(220, 20, 60, 0.85)",
    };
  });
}

function render(): void {
  if (!marking) {
    pageScrollbar.setMarkers([]);
    panelScrollbar.setMarkers([]);
    status.textContent = "";
    return;
  }
  const pageMarkers = markersFor(pageContent);
  const panelMarkers = markersFor(panelContent);
  pageScrollbar.setMarkers(pageMarkers);
  panelScrollbar.setMarkers(panelMarkers);
  status.textContent = `${pageMarkers.length} on page · ${panelMarkers.length} in panel`;
}

/* The e2e suite drives these directly — pushing a marker with no colour, or
 * with a known offset — which is far steadier than inferring behaviour from
 * whatever the rig's own content happens to lay out to. */
Object.assign(window, { vugluscrRig: { pageScrollbar, panelScrollbar } });

// Offsets shift whenever geometry does, so re-derive them rather than caching.
pageScrollbar.onLayout(render);
panelScrollbar.onLayout(render);

document.getElementById("mark")!.addEventListener("click", () => {
  marking = true;
  render();
});

document.getElementById("clear")!.addEventListener("click", () => {
  marking = false;
  render();
});
