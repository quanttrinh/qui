# Control plane + UI skeleton

Scaffolded 2026-11-20. This is a **runnable skeleton**, not a finished product.
It follows the architecture verified in `../spikes/` (Stencil v5 SSR via Astro
middleware, one shared stylesheet, shadow DOM preserved).

## Packages

| App                  | Purpose                                                                                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/control-plane` | Small Node HTTP service ([srvx](https://srvx.h3.dev/), run with type stripping) that owns SSR rendering, the component inventory and modulepreload derivation. |
| `apps/ui`            | Astro static site that prerenders pages through the control plane and registers the qui custom elements on the client.                                         |

## Endpoints (`apps/control-plane`)

```
GET  /health                       liveness
GET  /api/components               component inventory
POST /api/render                   { html, options } -> { html, components, preloads, diagnostics }
GET  /api/preloads?components=...  modulepreload tags for the listed tags
```

Run:

```sh
aube run dev:control      # control plane
aube run dev:ui           # Astro dev site
```

## Build

```sh
aube run build:ui
```

`apps/ui` prebuild copies the built `@quanttrinh/qui` component modules into
`public/standalone` and the Panda CSS into `public/`, so the generated
`modulepreload` links resolve. The Astro middleware calls
`renderPage()` on every prerendered HTML response, injecting DSD markup and
preload links into `<head>`.

Verified: the built UI hydrates in Chromium — shadow roots present, one marked
stylesheet link per root, 16px card radius, nested `qui-button` upgraded, 4
modulepreload links, no runtime errors.

## Intentional simplifications for the skeleton

- Uses the **current v4** `@quanttrinh/qui/ssr` API through
  `apps/control-plane/src/render.ts`. The v5 migration swaps this to
  `@quanttrinh/qui/ssr` with `streamToString()` / `reuseWindow: true` behind the
  same `renderFragment`/`renderPage` shape.
- Client registration imports individual `defineCustomElement()` exports;
  the v5 architecture replaces this with `standalone` autoLoader.
- Styles are copied from the existing `styled-system/`; the final design uses
  the app's single combined Panda stylesheet and the adopted-sheet helper from
  `../spikes/styles-api-v5/`.
- Component inventory is a static list; the final control plane can source it
  from Stencil's generated Custom Elements Manifest.
- Shadow DOM is preserved everywhere (no scoped/progressively-enhanced
  archetypes).

## Next steps

1. Port `render.ts` to v5 SSR options (`title`, `language`, `staticComponents`,
   `reuseWindow`) and drop the v4 hydrate wrapper.
2. Move CSS generation into the UI app's Panda config; emit one combined sheet.
3. Switch to v5 autoLoader and remove manual client registration.
4. Add repository/token management endpoints to the control plane, UI views for
   them, and tests.
