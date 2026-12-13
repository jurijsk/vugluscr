# Changelog

## 2.1.0

- The rail's canvas is sized again only when its size changed: setting it reallocated the bitmap on every render.
- `scrollWindow`: the rail scrolls another window, such as a same-origin
  iframe's, mounted in a `container` outside it. The other window's own
  scrollbar is the consumer's to hide.

## 2.0.0

First release on npm. The version carries over from the repository's own
history, so there is no 1.x on the registry.

- The rail takes over the page or any inner scroller, with several instances
  able to coexist on one page.
- Click-anywhere track with drag-continue, coloured markers in four lanes, and
  an optional SVG minimap of the content's block structure.
- Ships three ways: ESM and UMD for bundlers, and a self-contained IIFE with
  the theme inlined for a plain `<script>` tag, served by unpkg and jsDelivr.
- Structural CSS is injected by the library in `@layer vugluscr.structure`;
  `theme.css` is optional and holds only what is safe to restyle.
- Teardown is structural throughout — `dispose()` restores everything the rail
  changed, including the classes that hide the native scrollbar.
- The exported surface is deliberately narrow: `Scrollbar`, `ScrollRail`,
  `Scrollable`, the two scroll-host factories, and the option and marker types.
  The lifecycle stores, event emitters and the write-caching DOM wrapper are
  internal, so they stay free to change without a major version.
