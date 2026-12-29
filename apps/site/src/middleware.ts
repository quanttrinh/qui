import { renderToString } from "@quanttrinh/qui/ssr";
import { withShadowStylesheet } from "@quanttrinh/qui/ssr-styles";
import stylesHref from "@quanttrinh/qui/styles.css?url";
import { defineMiddleware } from "astro:middleware";

/** Renders the qui components of every page to declarative shadow DOM. */
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  if (response.headers.get("content-type")?.includes("text/html") !== true) {
    return response;
  }
  const { html, diagnostics } = await renderToString(
    await response.text(),
    withShadowStylesheet({ href: stylesHref }, { fullDocument: true, reuseWindow: true }),
  );
  for (const diagnostic of diagnostics) {
    console.warn("[qui]", diagnostic.messageText);
  }
  return new Response(html, response);
});
