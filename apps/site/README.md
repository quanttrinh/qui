# Example site

An [Astro](https://astro.build/) site that shows `@quanttrinh/qui` in use. GitHub Pages publishes it, with a preview for each pull request.

```sh
mise run build:qui     # first: the site uses the built library
mise run dev:site      # http://localhost:4321
mise run build:site
```

- `src/examples/` holds one example for each component. The home page shows them all, and each component page shows its example live and as code.
- Component pages and the guide are rendered from the READMEs in `packages/qui/src/components`. Edit those, not the site.
- `src/pages/screens/` holds complete screens.
- `src/middleware.ts` renders the components on every page to declarative shadow DOM.

A new component needs a README in the library and an example with the same name here.
