/**
 * Links qui's stylesheet into component shadow roots.
 *
 * Shadow roots do not inherit document styles, so every styled component gets
 * copies of the document's `<link data-qui-styles>` stylesheet links.
 * `setQuiStylesHref()` only adds or marks such a link. Browsers fetch and parse
 * each URL once. Server-rendered roots already contain the links and are left
 * alone.
 */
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

/** Creates a marked stylesheet link. */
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
  // Browsers hide the nonce attribute after load and keep it on the property;
  // Stencil's server DOM only has the attribute.
  const nonce = marked?.nonce || marked?.getAttribute("nonce") || undefined;
  linkShadowStylesheets(root, documentHrefs(document), nonce);
}

/**
 * Marks the document's stylesheet links for `hrefs`, adding any that are
 * missing to `<head>`. Components copy every marked link into their shadow
 * roots, so this is the only stylesheet configuration.
 */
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

/**
 * Uses `href` for components that render after this call, for stylesheets the
 * page cannot mark itself, such as a hashed bundler URL. Never pass
 * `theme.css`, which is document-only.
 */
export function setQuiStylesHref(href: string | string[]): void {
  markDocumentStylesheets(document, href);
}
