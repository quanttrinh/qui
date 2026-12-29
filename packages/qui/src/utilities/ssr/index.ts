import type { SerializeDocumentOptions } from "@stencil/core/compiler";

import { SHADOW_STYLES_HOST_SELECTOR, STYLESHEET_ATTRIBUTE, uniqueHrefs } from "../internal";
import { createStylesheetLink, linkShadowStylesheets } from "../styles";

export interface ShadowStylesheetOptions {
  /**
   * Component/app stylesheet URL used in each styled shadow root. This must not
   * point at `theme.css`, which is document-only.
   */
  href: string | string[];
  /**
   * CSP nonce for generated stylesheet links. Defaults to the document's
   * `meta[name="csp-nonce"]` value when present.
   */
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

/**
 * Marks the document's matching stylesheet links, or adds them to `<head>`, so
 * components rendered afterwards copy them into their shadow roots.
 */
export function injectDocumentStylesheet(
  document: Document,
  options: ShadowStylesheetOptions,
): void {
  const nonce = resolveNonce(document, options.nonce);
  for (const href of uniqueHrefs(options.href)) {
    const existing = [...document.querySelectorAll("link")].find(
      (link) => link.getAttribute("href") === href && link.getAttribute("rel") === "stylesheet",
    );
    if (existing === undefined) {
      document.head.append(createStylesheetLink(document, href, nonce));
    } else {
      existing.setAttribute(STYLESHEET_ATTRIBUTE, "");
    }
  }
}

/**
 * Adds the stylesheet links to every styled shadow root in an already rendered
 * document. `withShadowStylesheet()` does not need this.
 */
export function injectShadowStylesheet(document: Document, options: ShadowStylesheetOptions): void {
  linkRoots(document, uniqueHrefs(options.href), resolveNonce(document, options.nonce));
}

/**
 * Returns Stencil hydrate options that make the document link discoverable
 * before hydration. Components then inject their own shadow stylesheet links
 * while they connect, so no second document traversal is required.
 *
 * For documents that are already hydrated, call `injectShadowStylesheet()`
 * directly instead.
 */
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
