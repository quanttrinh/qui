import type { CollectionEntry } from "astro:content";

const COMPONENTS_URL = "https://github.com/quanttrinh/qui/blob/main/packages/qui/src/components/";

/** Prefixes a site path with the deployment base. */
export function route(path: string): string {
  return `${import.meta.env.BASE_URL.replace(/\/$/u, "")}/${path}`;
}

function siteHref(href: string, folder: string): string {
  const url = new URL(href, `${COMPONENTS_URL}${folder}`);
  if (!url.href.startsWith(COMPONENTS_URL)) {
    return href;
  }
  const page = /^(?:qui-([\w-]+)\/)?README\.md$/u.exec(
    url.pathname.slice(new URL(COMPONENTS_URL).pathname.length),
  );
  if (page === null) {
    return url.href;
  }
  return route(page[1] === undefined ? "guide/" : `components/${page[1]}/`) + url.hash;
}

/** Splits a rendered README into its introduction and reference, with links pointing at this site. */
export function readmeParts(entry: CollectionEntry<"readmes">): [intro: string, reference: string] {
  const folder = entry.id === "guide" ? "" : `qui-${entry.id}/`;
  let html = (entry.rendered?.html ?? "").replaceAll(
    /(<a [^>]*href=")([^"#][^"]*)"/gu,
    (_match, start: string, href: string) => `${start}${siteHref(href, folder)}"`,
  );
  // The table scrolls in a wrapper, because `display: block` would drop its semantics.
  html = html
    .replaceAll("<table>", '<div class="table"><table>')
    .replaceAll("</table>", "</table></div>");
  const split = html.indexOf("<h2");
  return split === -1 ? [html, ""] : [html.slice(0, split), html.slice(split)];
}
