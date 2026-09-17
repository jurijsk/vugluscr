/*---------------------------------------------------------------------------------------------
 *  vugluscr — structural styles
 *  The rules the mechanism depends on, owned by the library and injected by it
 *--------------------------------------------------------------------------------------------*/

/**
 * Layout the rail cannot work without: the two positioning modes, the
 * pointer-events routing that lets the track be dragged while the overlay
 * stays click-through, the clipping that keeps the canvas and minimap inside
 * their panes, and the suppression of the native scrollbar being replaced.
 *
 * These are not styling. A consumer that changed them would not restyle the
 * scrollbar, it would break it — so they are not shipped as a stylesheet to
 * import and override. `theme.css` carries everything that *is* meant to be
 * restyled.
 */
const structureCss = `
@layer vugluscr.structure, vugluscr.theme;

@layer vugluscr.structure {
	html.vugluscr_active,
	.vugluscr_embedded {
		scrollbar-width: none;
	}

	html.vugluscr_active::-webkit-scrollbar,
	.vugluscr_embedded::-webkit-scrollbar {
		display: none;
	}

	@scope (.vugluscr) {
		:scope {
			position: relative;
		}

		:scope.is_embedded {
			position: absolute;
			inset: 0;
			pointer-events: none;
			z-index: 5;
		}

		.scrollbar {
			position: fixed;
			top: 0;
			right: 0;
			z-index: 5;
			display: flex;
			align-items: stretch;
			pointer-events: none;

			> * {
				pointer-events: auto;
			}
		}

		:scope.is_embedded .scrollbar {
			position: absolute;
		}

		.minimap {
			position: relative;
			overflow: hidden;

			svg {
				position: absolute;
				top: 0;
				left: 0;
				display: block;
			}

			.thumb {
				position: absolute;
				left: 0;
				right: 0;
				pointer-events: none;
			}
		}

		.track {
			position: relative;
			overflow: hidden;
			box-sizing: border-box;

			canvas {
				position: absolute;
				top: 0;
				left: 0;
				display: block;
			}

			.thumb {
				position: absolute;
				left: 0;
				right: 0;
				pointer-events: auto;
			}
		}
	}
}
`;

const markerAttribute = "data-vugluscr";

/**
 * Put the structural rules in the document, once, no matter how many rails are
 * mounted. Injected rather than shipped as an importable file so a consumer
 * cannot forget them, load them in the wrong order, or override them by
 * accident — the library's own layout is not the consumer's to configure.
 *
 * Called from `ScrollRail`'s constructor, which is the innermost point every
 * mounted rail passes through.
 */
export function injectStructureStyles(): void {
  if (document.querySelector(`style[${markerAttribute}="structure"]`)) {
    return;
  }
  const styleElement = document.createElement("style");
  styleElement.setAttribute(markerAttribute, "structure");
  styleElement.textContent = structureCss;
  document.head.appendChild(styleElement);
}
