import { Scrollbar, type ScrollMarker } from "vugluscr";
import "../src/theme.css";

/* The pathological case, as a page you can actually drag.
 *
 * The rig in index.html covers correctness at ordinary lengths. This one covers the regime where
 * the arithmetic stops being forgiving: a document of a few MB, on the order of a million pixels
 * of scroll against a laptop-height viewport, which is around a thousand content pixels per pixel
 * of track.
 *
 * At that ratio a proportional thumb is under a pixel tall, so MIN_THUMB_HEIGHT binds and every
 * mapping has to account for a thumb taller than its share of the track. Two bugs lived here and
 * were invisible at ordinary lengths: the thumb hung past the bottom of its track (clipped away
 * entirely by `overflow: hidden`, so it vanished at the end of the document), and a full-length
 * drag stopped about 25 viewports short of the end.
 *
 * Markers are placed on the headings, which also makes the marker lane legible at this scale.
 *
 * The document itself is not committed — see .gitignore. Any .md dropped into test-rig/ is picked
 * up, lowest filename first, so a fixture can be swapped without touching this file. With none
 * present the page says so and the e2e suite skips, rather than either one failing in a way that
 * looks like a bug in the rail.
 */

const fixtures = import.meta.glob<string>("./*.md", {
  query: "?url",
  import: "default",
  eager: true,
});
const [fixtureName, fixtureUrl] = Object.entries(fixtures).sort(([a], [b]) =>
  a.localeCompare(b),
)[0] ?? [null, null];

const viewer = document.getElementById("viewer") as HTMLElement;
const content = document.getElementById("viewerContent") as HTMLElement;
const stats = document.getElementById("stats") as HTMLElement;

/** Rendered height of one line, in em, as `long-document.css` lays these blocks out. */
const EM_PER_CODE_LINE = 1.45;
const EM_PER_HEADING = 1.25;

/**
 * Render the markdown as blocks without parsing it: a `### ` line becomes a heading and every
 * other run of lines becomes a `pre`. Faithful enough for a scroll rig — what matters is a
 * realistic distribution of block heights, not the formatting.
 *
 * Each block is stamped with an intrinsic-size estimate so `content-visibility` can skip it.
 * The estimate is what makes scrollHeight *move* as you scroll into fresh territory, which is a
 * condition the rail has to survive rather than an artefact of the rig.
 */
function render(markdown: string): void {
  const lines = markdown.split("\n");
  const fragment = document.createDocumentFragment();
  let block: string[] = [];

  const flush = (): void => {
    if (!block.length) {
      return;
    }
    const pre = document.createElement("pre");
    pre.textContent = block.join("\n");
    pre.style.setProperty("--block-size-estimate", `${(block.length * EM_PER_CODE_LINE).toFixed(1)}em`);
    fragment.appendChild(pre);
    block = [];
  };

  for (const line of lines) {
    if (line.startsWith("### ")) {
      flush();
      const heading = document.createElement("h3");
      heading.textContent = line.slice(4);
      heading.style.setProperty("--block-size-estimate", `${EM_PER_HEADING}em`);
      fragment.appendChild(heading);
      continue;
    }
    block.push(line);
  }
  flush();
  content.appendChild(fragment);
}

function headingMarkers(): ScrollMarker[] {
  const originTop = content.getBoundingClientRect().top;
  return Array.from(content.querySelectorAll("h3")).map((heading) => {
    const rect = heading.getBoundingClientRect();
    return { start: rect.top - originTop, end: rect.bottom - originTop, color: "rgba(220, 20, 60, 0.85)" };
  });
}

async function main(): Promise<void> {
  // Announced before anything can fail, so a test can tell "no fixture" from "rig is broken".
  Object.assign(window, { vugluscrLongDocument: { fixture: fixtureName } });

  if (!fixtureUrl) {
    stats.textContent = "no fixture";
    content.innerHTML =
      "<p class='no-fixture'>No long-document fixture. Drop a large <code>.md</code> into " +
      "<code>test-rig/</code> — it is gitignored, so anything will do.</p>";
    return;
  }

  const markdown = await (await fetch(fixtureUrl)).text();
  render(markdown);

  const scrollbar = new Scrollbar({
    scrollContainer: viewer,
    container: viewer.parentElement!,
    contentElement: content,
    // The minimap reads every block's geometry, which forces the whole-document layout that
    // `content-visibility` exists to avoid here. Off, deliberately — the track is what this
    // rig is for.
    showMinimap: false,
  });

  const report = (): void => {
    const perTrackPx = Math.round((viewer.scrollHeight - viewer.clientHeight) / viewer.clientHeight);
    stats.textContent =
      `${(markdown.length / 1024 / 1024).toFixed(1)} MB · ` +
      `${viewer.scrollHeight.toLocaleString()} px of scroll · ` +
      `~${perTrackPx.toLocaleString()} content px per track px`;
  };
  report();
  viewer.addEventListener("scroll", report, { passive: true });

  // The e2e suite drives these rather than inferring state from the rendered page.
  Object.assign(window, {
    vugluscrLongDocument: { fixture: fixtureName, scrollbar, viewer, content, headingMarkers },
  });

  scrollbar.onLayout(() => scrollbar.setMarkers(headingMarkers()));
  scrollbar.setMarkers(headingMarkers());

  document.getElementById("toTop")!.addEventListener("click", () => viewer.scrollTo(0, 0));
  document.getElementById("toEnd")!.addEventListener("click", () => viewer.scrollTo(0, viewer.scrollHeight));
}

void main();
