/** Shadow roots do not inherit document styles, so components copy the `<link data-qui-styles>`. */
import { STYLESHEET_ATTRIBUTE, STYLESHEET_SELECTOR } from "../internal/index.js";

/** Copies the document's marked link into the host's shadow root, unless it has one. */
export function ensureShadowStylesheet(host: HTMLElement): void {
  const root = host.shadowRoot;
  const link = host.ownerDocument.querySelector<HTMLLinkElement>(STYLESHEET_SELECTOR);
  if (root === null || link === null || root.querySelector(STYLESHEET_SELECTOR) !== null) {
    return;
  }
  const copy = link.cloneNode() as HTMLLinkElement;
  // Firefox does not clone the nonce. Stencil's server DOM only has the attribute, which is cloned.
  if (link.nonce) {
    copy.nonce = link.nonce;
  }
  root.prepend(copy);
}

/** Marks the document's link for `href`, or adds one to `<head>`. Only one link stays marked. */
export function markDocumentStylesheet(document: Document, href: string, nonce?: string): void {
  for (const marked of document.querySelectorAll(STYLESHEET_SELECTOR)) {
    marked.removeAttribute(STYLESHEET_ATTRIBUTE);
  }
  let link = [...document.querySelectorAll('link[rel="stylesheet"]')].find(
    (candidate) => candidate.getAttribute("href") === href,
  );
  if (link === undefined) {
    link = document.createElement("link");
    link.setAttribute("rel", "stylesheet");
    link.setAttribute("href", href);
    if (nonce) {
      link.setAttribute("nonce", nonce);
    }
    document.head.append(link);
  }
  link.setAttribute(STYLESHEET_ATTRIBUTE, "");
}

/** For a stylesheet the page cannot mark itself, e.g. with a hashed URL. */
export function setQuiStylesHref(href: string): void {
  markDocumentStylesheet(document, href);
}
