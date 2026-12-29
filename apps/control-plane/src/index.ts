/**
 * Control plane HTTP entry point (skeleton).
 *
 * Endpoints:
 *   GET  /health                      liveness
 *   GET  /api/components              component inventory
 *   POST /api/render                  { html, options } -> rendered HTML + preloads
 *   GET  /api/preloads?components=...  modulepreload tags for a component list
 */
import { serve } from "srvx";

import { findComponent, listComponents } from "./registry.ts";
import { renderFragment, type RenderOptions } from "./render.ts";

export interface ControlPlaneOptions {
  port?: number;
  stylesHref?: string;
  moduleBase?: string;
}

export function createControlPlane(defaults: ControlPlaneOptions = {}) {
  const stylesHref = defaults.stylesHref ?? "/styles.css";
  const moduleBase = defaults.moduleBase ?? "/standalone/";

  return serve({
    port: defaults.port ?? Number(process.env.PORT ?? 8787),
    async fetch(request) {
      const url = new URL(request.url);

      if (url.pathname === "/health") {
        return Response.json({ ok: true, service: "qui-control-plane" });
      }

      if (url.pathname === "/api/components" && request.method === "GET") {
        return Response.json({ components: listComponents() });
      }

      if (url.pathname === "/api/components" && request.method === "POST") {
        // Reserved for registry mutations in a later phase.
        return new Response("not implemented", { status: 501 });
      }

      if (url.pathname === "/api/preloads" && request.method === "GET") {
        const tags = (url.searchParams.get("components") ?? "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
          .filter((tag) => findComponent(tag));
        return Response.json({
          links: tags.map((tag) => `<link rel="modulepreload" href="${moduleBase}${tag}.js">`),
        });
      }

      if (url.pathname === "/api/render" && request.method === "POST") {
        const body = (await request.json()) as {
          html?: string;
          options?: RenderOptions;
        };
        if (typeof body.html !== "string") {
          return Response.json({ error: "html must be a string" }, { status: 400 });
        }
        const result = await renderFragment(body.html, {
          ...defaults,
          ...body.options,
          stylesHref: body.options?.stylesHref ?? stylesHref,
          moduleBase: body.options?.moduleBase ?? moduleBase,
        });
        return Response.json(result);
      }

      return new Response("not found", { status: 404 });
    },
  });
}

if (import.meta.main) {
  const server = await createControlPlane().ready();
  console.log(`control-plane listening on ${server.url}`);
}

export { renderFragment, renderPage } from "./render.ts";
