/**
 * Put the structural rules in the document, once, no matter how many rails are
 * mounted. Injected rather than shipped as an importable file so a consumer
 * cannot forget them, load them in the wrong order, or override them by
 * accident — the library's own layout is not the consumer's to configure.
 *
 * Called from `ScrollRail`'s constructor, which is the innermost point every
 * mounted rail passes through.
 */
export declare function injectStructureStyles(): void;
