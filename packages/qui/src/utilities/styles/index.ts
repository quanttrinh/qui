/**
 * Links qui's stylesheet into component shadow roots.
 *
 * Shadow roots do not inherit document styles, so every styled component gets
 * `<link data-qui-styles>` copies of the document's marked stylesheet links, or
 * of the hrefs passed to `setQuiStylesHref()`. Browsers fetch and parse each
 * URL once. Server-rendered roots already contain the links and are left alone.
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

// A global key, so separately bundled copies of this module share one value.
function hrefKey(): symbol {
  return Symbol.for("@quanttrinh/qui/styles-href");
}

function configuredHrefs(): string[] | undefined {
  const value: unknown = Reflect.get(globalThis, hrefKey());
  return Array.isArray(value) && value.every((href): href is string => typeof href === "string")
    ? value
    : undefined;
}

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
  // Browsers hide the nonce attribute after load; the property keeps it.
  const marked = document.querySelector<HTMLLinkElement>(STYLESHEET_SELECTOR);
  const nonce = [marked?.nonce, marked?.getAttribute("nonce")].find(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  linkShadowStylesheets(root, configuredHrefs() ?? documentHrefs(document), nonce);
}

/**
 * Sets the stylesheet URLs for components that render after this call,
 * instead of reading them from the document's marked links. Never pass
 * `theme.css`, which is document-only.
 */
export function setQuiStylesHref(href: string | string[]): void {
  Reflect.set(globalThis, hrefKey(), uniqueHrefs(href));
}

/** Returns the URLs set with `setQuiStylesHref()`. */
export function getQuiStylesHref(): string[] | undefined {
  return configuredHrefs();
}

/** Goes back to reading the document's marked links. */
export function resetQuiStylesHref(): void {
  Reflect.deleteProperty(globalThis, hrefKey());
}
