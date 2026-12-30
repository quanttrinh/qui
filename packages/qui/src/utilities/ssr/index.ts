import type { SerializeDocumentOptions } from "@stencil/core/compiler";

import { shareMessages } from "../internal/messages.js";
import { markDocumentStylesheet } from "../styles/index.js";

export interface ShadowStylesheetOptions {
  /** URL of the stylesheet for the page and every shadow root. */
  href: string;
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

/** Stencil SSR options that give each document its stylesheet link and the registered messages. */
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
      markDocumentStylesheet(document, options.href, resolveNonce(document, options.nonce));
      shareMessages(document.defaultView);
      await beforeSsr?.(document);
    },
  };
}
