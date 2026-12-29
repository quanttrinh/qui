import type { SerializeDocumentOptions } from "@stencil/core/compiler";

import { SHADOW_STYLES_HOST_SELECTOR, uniqueHrefs } from "../internal/index.js";
import { linkShadowStylesheets, markDocumentStylesheets } from "../styles/index.js";

export interface ShadowStylesheetOptions {
  /** Component stylesheet URL for each shadow root. Never `theme.css`, which is document-only. */
  href: string | string[];
  /** CSP nonce for generated links. Defaults to the document's `meta[name="csp-nonce"]`. */
  nonce?: string;
}

/** Stencil's render options, limited to the serialization mode qui supports. */
export interface SsrRenderOptions extends Omit<SerializeDocumentOptions, "serializeShadowRoot"> {
  serializeShadowRoot?: "declarative-shadow-dom" | false;
}

/** An explicit nonce, or the document's `<meta name="csp-nonce">`. */
function resolveNonce(document: Document, nonce: string | undefined): string | undefined {
  return (
    nonce ?? document.querySelector('meta[name="csp-nonce"]')?.getAttribute("content") ?? undefined
  );
}

function linkRoots(root: Document | ShadowRoot, hrefs: string[], nonce: string | undefined): void {
  for (const element of root.querySelectorAll(SHADOW_STYLES_HOST_SELECTOR)) {
    const { shadowRoot } = element;
    if (shadowRoot !== null) {
      linkShadowStylesheets(shadowRoot, hrefs, nonce);
      linkRoots(shadowRoot, hrefs, nonce);
    }
  }
}

/** Marks or adds the document's stylesheet links, which components copy into their shadow roots. */
export function injectDocumentStylesheet(
  document: Document,
  options: ShadowStylesheetOptions,
): void {
  markDocumentStylesheets(document, options.href, resolveNonce(document, options.nonce));
}

/** Adds the links to an already rendered document. `withShadowStylesheet()` does not need this. */
export function injectShadowStylesheet(document: Document, options: ShadowStylesheetOptions): void {
  linkRoots(document, uniqueHrefs(options.href), resolveNonce(document, options.nonce));
}

/** Stencil hydrate options that add the links before render, without a second pass over the document. */
export function withShadowStylesheet(
  options: ShadowStylesheetOptions,
  renderOptions: SsrRenderOptions = {},
): SsrRenderOptions {
  const { beforeSsr } = renderOptions;
  const serializeShadowRoot: unknown = renderOptions.serializeShadowRoot;
  if (
    serializeShadowRoot !== undefined &&
    serializeShadowRoot !== false &&
    serializeShadowRoot !== "declarative-shadow-dom"
  ) {
    throw new Error(
      "qui SSR supports only declarative shadow DOM. Use serializeShadowRoot: 'declarative-shadow-dom' or false.",
    );
  }

  return {
    ...renderOptions,
    async beforeSsr(document: Document): Promise<void> {
      injectDocumentStylesheet(document, options);
      await beforeSsr?.(document);
    },
  };
}
