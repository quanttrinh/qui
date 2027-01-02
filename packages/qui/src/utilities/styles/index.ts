/** Shadow roots do not inherit document styles, so components adopt or copy `<link data-qui-styles>`. */
import { STYLESHEET_ATTRIBUTE, STYLESHEET_SELECTOR } from "../internal/index.js";

const documentLinks = new WeakMap<Document, HTMLLinkElement>();
const constructedSheets = new WeakMap<CSSStyleSheet, CSSStyleSheet | null>();
const adoptedByRoot = new WeakMap<ShadowRoot, CSSStyleSheet>();

function getDocumentStylesheet(document: Document): HTMLLinkElement | null {
  const cached = documentLinks.get(document);
  if (cached !== undefined && cached.isConnected && cached.hasAttribute(STYLESHEET_ATTRIBUTE)) {
    return cached;
  }
  const link = document.querySelector<HTMLLinkElement>(STYLESHEET_SELECTOR);
  if (link !== null) {
    documentLinks.set(document, link);
  }
  return link;
}

function collectCssRules(sheet: CSSStyleSheet, out: string[]): boolean {
  let rules: CSSRuleList;
  try {
    rules = sheet.cssRules;
  } catch {
    return false;
  }
  for (const rule of rules) {
    if (rule instanceof CSSImportRule) {
      const nested: string[] = [];
      if (rule.styleSheet !== null && collectCssRules(rule.styleSheet, nested)) {
        let block = nested.join("");
        if (rule.layerName !== null) {
          block = `@layer ${rule.layerName}{${block}}`;
        }
        if (rule.supportsText) {
          block = `@supports ${rule.supportsText}{${block}}`;
        }
        if (rule.media.mediaText) {
          block = `@media ${rule.media.mediaText}{${block}}`;
        }
        out.push(block);
      }
    } else {
      out.push(rule.cssText);
    }
  }
  return true;
}

function getConstructedSheet(document: Document, link: HTMLLinkElement): CSSStyleSheet | null {
  const SheetCtor = document.defaultView?.CSSStyleSheet;
  const source = link.sheet;
  if (typeof SheetCtor !== "function" || source === null || source === undefined) {
    return null;
  }
  if (constructedSheets.has(source)) {
    return constructedSheets.get(source) ?? null;
  }
  const out: string[] = [];
  if (!collectCssRules(source, out)) {
    constructedSheets.set(source, null);
    return null;
  }
  try {
    const sheet = new SheetCtor();
    sheet.replaceSync(out.join(""));
    constructedSheets.set(source, sheet);
    return sheet;
  } catch {
    constructedSheets.set(source, null);
    return null;
  }
}

/** Adopts a shared stylesheet from `<link data-qui-styles>` on client mounts, or clones the link for SSR and fallbacks. */
export function ensureShadowStylesheet(host: HTMLElement): void {
  const root = host.shadowRoot;
  if (root === null) {
    return;
  }
  const link = getDocumentStylesheet(host.ownerDocument);
  if (
    link === null ||
    (root.childElementCount > 0 && root.querySelector(STYLESHEET_SELECTOR) !== null)
  ) {
    return;
  }
  if ("adoptedStyleSheets" in root) {
    const sheet = getConstructedSheet(host.ownerDocument, link);
    if (sheet !== null) {
      const previous = adoptedByRoot.get(root);
      if (previous === sheet && root.adoptedStyleSheets.includes(sheet)) {
        return;
      }
      if (previous === undefined && root.adoptedStyleSheets.length === 0) {
        root.adoptedStyleSheets = [sheet];
      } else {
        const rest =
          previous === undefined
            ? root.adoptedStyleSheets
            : root.adoptedStyleSheets.filter((candidate) => candidate !== previous);
        root.adoptedStyleSheets = [sheet, ...rest];
      }
      adoptedByRoot.set(root, sheet);
      return;
    }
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
  let link = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].find(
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
  documentLinks.set(document, link);
}

/** For a stylesheet the page cannot mark itself, e.g. with a hashed URL. */
export function setQuiStylesHref(href: string): void {
  markDocumentStylesheet(document, href);
}
