# @quanttrinh/qui

Material Design 3 web components built with [Stencil](https://stenciljs.com/) v5 and
styled with [PandaCSS](https://panda-css.com/).

The package ships standalone custom elements, an auto-loader, one shared component
stylesheet, a theme stylesheet, and Stencil's SSR module.

## Installation

The package is published to GitHub Packages. Add an `.npmrc`:

```ini
@quanttrinh:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

`GITHUB_TOKEN` needs at least `read:packages`.

```sh
aube add @quanttrinh/qui
```

## Quick start

Load the theme once and mark the component stylesheet with `data-qui-styles`. Each
component copies the marked link into its shadow root; the browser fetches it once.

```html
<link rel="stylesheet" href="/theme.css" />
<link rel="stylesheet" href="/styles.css" data-qui-styles />
```

Serve `@quanttrinh/qui/theme.css` and `@quanttrinh/qui/styles.css` at those URLs.
Never mark `theme.css`: it is document-only, and its custom properties already
inherit into shadow roots.

Then either load the auto-loader, which defines components as they appear in the DOM:

```html
<script type="module" src="/standalone/loader.js"></script>
```

(copy `dist/standalone/` to your public directory, as `apps/ui` does), or import only
the components a page uses:

```ts
import { defineCustomElement as defineButton } from "@quanttrinh/qui/qui-button";

defineButton();
```

If the page cannot mark the stylesheet `<link>` itself (for example a hashed URL injected
by a bundler), mark or add it before the components render:

```ts
import { setQuiStylesHref } from "@quanttrinh/qui/runtime";

setQuiStylesHref("/assets/qui-components.css");
```

## TypeScript

Importing from the package root loads Stencil's global element declarations:

```ts
import type { Components } from "@quanttrinh/qui";

const button = document.querySelector("qui-button") as HTMLQuiButtonElement;
const props: Components.QuiButton = button;
```

## Components

Each component is documented next to its source in
[`src/components`](./src/components/README.md).

## Server rendering

Call Stencil's SSR module directly. `withShadowStylesheet()` adds the marked document
link before rendering, so every declarative shadow root gets the same link and the
page is styled before JavaScript loads:

```ts
import { renderToString } from "@quanttrinh/qui/ssr";
import { withShadowStylesheet } from "@quanttrinh/qui/ssr-styles";

const { html, components, diagnostics } = await renderToString(
    markup,
    withShadowStylesheet({ href: "/styles.css" }, { fullDocument: true, reuseWindow: true }),
);
```

- `components` lists the rendered tags, for `modulepreload` links (see
  `apps/control-plane/src/render.ts`).
- Links use the `nonce` option, or the document's `<meta name="csp-nonce">`.
- Only declarative shadow DOM is supported, or `serializeShadowRoot: false` to render on
  the client.
- For a document that is already rendered, call `injectShadowStylesheet(document, options)`.
- Render nested parts together so field, tabs, dialog and option context resolves on the
  server. Cross-shadow-root ARIA links are added after hydration.

The generated stylesheet hides popover, select, combobox, dialog body, tab panel and
accordion body content until their elements are defined. Server-rendered hosts carry
Stencil's `hydrated` class and stay visible.

## Styling

Host elements only take layout from the document; visuals live on the internal root.
Use `::part(...)` for internal styling:

```css
qui-card {
    width: 100%;
}

qui-card::part(root) {
    padding: 2rem;
}
```

### Panda

Point an app's Panda config at the design system to share tokens and recipes:

```ts
import { defineConfig } from "@pandacss/dev";

export default defineConfig({
    designSystem: "@quanttrinh/qui",
    include: ["./src/**/*.{js,jsx,ts,tsx,astro}"],
    outdir: "styled-system",
});
```

Mark the resulting combined stylesheet with `data-qui-styles` instead of `styles.css`.
Keep one `@layer reset, base, tokens, recipes, utilities;` declaration in the app entry.

### Runtime theme

```ts
import { applyTheme, clearColors } from "@quanttrinh/qui/theme";

applyTheme({ source: "#2b4fc4", dark: true });
clearColors();
```

`applyTheme()` writes through the CSSOM, so it works under strict `style-src` policies.

## Entry points

| Entry                        | Purpose                           |
| ---------------------------- | --------------------------------- |
| `@quanttrinh/qui`            | All components and element types  |
| `@quanttrinh/qui/<tag>`      | One component                     |
| `@quanttrinh/qui/standalone` | Standalone build                  |
| `@quanttrinh/qui/ssr`        | Stencil SSR module                |
| `@quanttrinh/qui/ssr-styles` | Stylesheet links for SSR          |
| `@quanttrinh/qui/runtime`    | `setQuiStylesHref()`              |
| `@quanttrinh/qui/theme`      | Runtime color scheme helpers      |
| `@quanttrinh/qui/theme.css`  | Theme custom properties           |
| `@quanttrinh/qui/styles.css` | Component CSS                     |
| `@quanttrinh/qui/css`, …     | Generated Panda helpers and types |

## Development

```sh
aube run dev             # Stencil dev server
aube run build           # production build, checked by publint
aube run test            # all test projects
aube run test:unit       # or :integration, :browser, :smoke, :watch
```

The styles plugin runs `panda codegen` before Stencil reads the components and writes
`styled-system/styles.css` and `theme.css` on every build. Stencil's `global-style`
outputs then publish them as `dist/assets/styles.css` (with Stencil's pre-hydration
rules and each component's `globalStyle`) and `dist/assets/theme.css`.

Tests use `@stencil/vitest`:

- `*.unit.test.ts` — Node, including SSR against the built `dist/ssr`
- `*.integration.test.ts` — SSR and hydration in Chromium, Firefox and WebKit
- `*.browser.test.ts(x)` — Chromium, or all three browsers with `mise run test:browsers`
- `tests/**/*.smoke.browser.test.ts` — cross-browser smoke tests

The test scripts set `NODE_ENV=test`, which builds the test loader into `.stencil-test`.

## Controllers and context

Components compose `ControllerHostMixin`; controllers take the host in their constructor
and register themselves. Context uses [`@lit/context`](https://lit.dev/docs/data/context/)
through `provideContext()` and `ContextPartController`; see
[`src/components/shared/context`](./src/components/shared/context/README.md).
