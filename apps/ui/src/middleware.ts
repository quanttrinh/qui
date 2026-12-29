import { renderPage } from "@quanttrinh/qui-control-plane/render";
/** Build-time SSR: Astro prerenders the page, then the control plane renders its qui components. */
import { defineMiddleware } from "astro:middleware";

export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return response;

  const source = await response.text();
  const { html, diagnostics, components } = await renderPage(source, {
    stylesHref: "/styles.css",
  });
  for (const diagnostic of diagnostics) {
    console.warn("[qui]", diagnostic);
  }
  console.info(`[qui] rendered components: ${components.join(", ") || "(none)"}`);

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
