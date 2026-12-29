/** Shadow roots do not inherit document styles, so components copy the `<link data-qui-styles>` links. */
import {
  SHADOW_STYLES_MARKER,
  STYLESHEET_ATTRIBUTE,
  STYLESHEET_SELECTOR,
  uniqueHrefs,
} from "../internal";

export {
  SHADOW_STYLES_HOST_SELECTOR,
  SHADOW_STYLES_MARKER,
  STYLESHEET_ATTRIBUTE,
  STYLESHEET_SELECTOR,
} from "../internal";

function documentHrefs(document: Document): string[] {
  return uniqueHrefs(
    [...document.querySelectorAll(STYLESHEET_SELECTOR)].map(
      (link) => link.getAttribute("href") ?? "",
    ),
  );
}

export function createStylesheetLink(
  document: Document,
  href: string,
  nonce?: string,
): HTMLLinkElement {
  const link = document.createElement("link");
  link.setAttribute("rel", "stylesheet");
  link.setAttribute("href", href);
  link.setAttribute(STYLESHEET_ATTRIBUTE, "");
  if (nonce !== undefined && nonce.length > 0) {
    link.setAttribute("nonce", nonce);
  }
  return link;
}

/** Adds the links as the first children of `root` unless it already has some. */
export function linkShadowStylesheets(
  root: ShadowRoot,
  hrefs: readonly string[],
  nonce?: string,
): void {
  if (hrefs.length === 0 || root.querySelector(STYLESHEET_SELECTOR) !== null) {
    return;
  }
  const document = root.ownerDocument;
  root.prepend(...hrefs.map((href) => createStylesheetLink(document, href, nonce)));
}

/** Marks a styled host and links the stylesheet into its shadow root. */
export function ensureShadowStylesheet(host: HTMLElement): void {
  host.setAttribute(SHADOW_STYLES_MARKER, "");
  const root = host.shadowRoot;
  if (root === null) {
    return;
  }
  const document = host.ownerDocument;
  const marked = document.querySelector<HTMLLinkElement>(STYLESHEET_SELECTOR);
  // Browsers move the nonce to a property after load. Stencil's server DOM only has the attribute.
  const nonce = marked?.nonce || marked?.getAttribute("nonce") || undefined;
  linkShadowStylesheets(root, documentHrefs(document), nonce);
}

/** Marks the document's links for `hrefs`, and adds missing ones to `<head>`. */
export function markDocumentStylesheets(
  document: Document,
  href: string | string[],
  nonce?: string,
): void {
  for (const value of uniqueHrefs(href)) {
    const existing = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].find(
      (link) => link.getAttribute("href") === value,
    );
    if (existing === undefined) {
      document.head.append(createStylesheetLink(document, value, nonce));
    } else {
      existing.setAttribute(STYLESHEET_ATTRIBUTE, "");
    }
  }
}

/** For stylesheets the page cannot mark itself, e.g. hashed URLs. Never `theme.css`, which is document-only. */
export function setQuiStylesHref(href: string | string[]): void {
  markDocumentStylesheets(document, href);
}
