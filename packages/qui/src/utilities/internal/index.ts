/**
 * Stylesheet helpers shared by the client runtime and the SSR helper.
 */

/** Attribute that marks a document or shadow-root stylesheet managed by qui. */
export const STYLESHEET_ATTRIBUTE = "data-qui-styles";
/** Selector for stylesheet links managed by qui. */
export const STYLESHEET_SELECTOR = `link[${STYLESHEET_ATTRIBUTE}]`;
/** Set by components that call `ensureShadowStylesheet`. */
export const SHADOW_STYLES_MARKER = "data-qui-shadow-styles";
/** Selector for hosts that opted into shadow-root stylesheet management. */
export const SHADOW_STYLES_HOST_SELECTOR = `[${SHADOW_STYLES_MARKER}]`;

const REL_TOKEN_SPLIT = /\s+/u;

/** Removes empty and duplicate stylesheet hrefs while preserving order. */
export function uniqueHrefs(href: string | string[]): string[] {
  const values = Array.isArray(href) ? href : [href];
  const hrefs: string[] = [];

  for (const value of values) {
    if (value.length > 0 && !hrefs.includes(value)) {
      hrefs.push(value);
    }
  }

  return hrefs;
}

/** Returns whether a `rel` token list identifies a primary stylesheet. */
export function isPrimaryStylesheetRel(rel: string | null | undefined): boolean {
  if (rel === null || rel === undefined) {
    return false;
  }
  const tokens = rel.toLowerCase().split(REL_TOKEN_SPLIT);
  return tokens.includes("stylesheet") && !tokens.includes("alternate");
}
