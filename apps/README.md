# Apps

Two small apps that use `@quanttrinh/qui`. Both are working skeletons, not finished products.

| App             | Purpose                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------- |
| `control-plane` | HTTP service on [srvx](https://srvx.h3.dev/) that renders components with Stencil's SSR and lists their modules |
| `ui`            | Astro static site whose pages are rendered by the control plane at build time                                   |

```sh
mise run build:qui        # first: both apps use the built library
mise run dev:control      # http://localhost:8787, or set PORT
mise run dev:ui
mise run build:ui
```

## Control plane

```
GET  /health                       liveness
GET  /api/components               component list
POST /api/render                   { html, options } -> { html, components, preloads, diagnostics, hydratedCount }
GET  /api/preloads?components=...  modulepreload tags for the listed components
```

`src/registry.ts` lists the components by hand. Add new top-level components there.

## UI

- `scripts/sync-components.ts` copies the library's standalone modules and
  stylesheets into `public/` before each run.
- `src/middleware.ts` passes every prerendered page through `renderPage()`, which
  adds declarative shadow DOM and `modulepreload` links.
- The page loads the library's auto-loader, which defines components as they appear.
