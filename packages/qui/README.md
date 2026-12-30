# @quanttrinh/qui

Material Design 3 web components built with [Stencil](https://stenciljs.com/) v5 and
styled with [PandaCSS](https://panda-css.com/).

The package ships standalone custom elements, an auto-loader, one shared component
stylesheet with the theme, and Stencil's SSR module.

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

Mark the stylesheet with `data-qui-styles`. It holds the theme and the component styles. Each
component copies the marked link, with settings such as `integrity`, into its shadow root; the
browser fetches it once. Mark only one link.

```html
<link rel="stylesheet" href="/styles.css" data-qui-styles />
```

Serve `@quanttrinh/qui/styles.css` at that URL.

Then either import the auto-loader, which defines components as they appear in the DOM
and loads only the ones a page uses:

```ts
import "@quanttrinh/qui/loader";
```

or import the components yourself:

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

Set `moduleResolution` to `bundler`. Importing from the package root loads Stencil's global
element declarations:

```ts
import type { Components } from "@quanttrinh/qui";

const button = document.querySelector("qui-button") as HTMLQuiButtonElement;
const props: Components.QuiButton = button;
```

### Frameworks

The elements work in these frameworks without wrappers, but their templates need types for the
props and events. Load the matching file once, in a `.d.ts` file or through
`compilerOptions.types`:

```ts
import "@quanttrinh/qui/types/react";
```

| Framework     | Entry          | A `valuechange` handler              |
| ------------- | -------------- | ------------------------------------ |
| Astro 7       | `types/astro`  | `addEventListener()` in a `<script>` |
| Preact 10.28+ | `types/preact` | `onvaluechange`                      |
| React 19+     | `types/react`  | `onvaluechange`                      |
| Svelte 5+     | `types/svelte` | `onvaluechange`                      |
| Vue 3.5+      | `types/vue`    | `@valuechange`                       |

Astro templates use attribute names, such as `heading-level`. Vue only reports unknown props with
`strictTemplates` in `vueCompilerOptions`.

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

- `components` lists the rendered tags, for `modulepreload` links.
- Links use the `nonce` option, or the document's `<meta name="csp-nonce">`.
- Only declarative shadow DOM is supported, or `serializeShadowRoot: false` to render on
  the client.
- Render nested parts together so field, tabs, dialog and option context resolves on the
  server. Cross-shadow-root ARIA links are added after hydration.

The generated stylesheet hides popover, select, combobox, dialog body, tab panel and
accordion body content until their elements are defined. Server-rendered hosts carry
Stencil's `hydrated` class and stay visible.

## Languages

qui adds a few words of its own, such as the names of its buttons, in English. Register them once
for each other language. The page's `<html lang>` decides which are used, and `fr-CA` also finds
`fr`:

```ts
import { registerMessages } from "@quanttrinh/qui/messages";

registerMessages("fr", {
    increment: "Augmenter",
    decrement: "Diminuer",
    showPassword: "Afficher le mot de passe",
    toggleOptions: "Afficher les options",
    chooseDate: "Choisir une date",
    selectOption: "Choisir une option",
    noOptions: "Aucune option",
    noResults: "Aucun résultat",
    loading: "Chargement…",
    options: (count) => `${count} ${count < 2 ? "option" : "options"}`,
    results: (count) => `${count} ${count < 2 ? "résultat" : "résultats"}`,
    invalid: "Valeur incorrecte",
    // Optional
    valueMissing: "Remplissez ce champ.",
    rangeUnderflow: ({ min }) => `La valeur minimale est ${min}.`,
});
```

- Register before the components render: import the file before the loader. When rendering on a
  server, register there and in the browser, and render with `withShadowStylesheet()`.
- A slot such as `empty`, or the `placeholder` of an input, wins for one component.
- The browser words validation messages, in its own language rather than the page's. To use the
  page's language, register messages named after the
  [`ValidityState`](https://developer.mozilla.org/en-US/docs/Web/API/ValidityState) flags. A function
  gets the native `type`, the limits and the `length` of the text. Any you leave out stay the
  browser's.
- A control marked `invalid` uses its field's error text first.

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

Point an app's Panda config at the design system to share its tokens and generated helpers:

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

### Theme

The theme is plain CSS. One seed color sets the accent, and the `dark` class or `color-scheme`
sets the scheme:

```css
:root {
    --qui-seed: #2b4fc4;
    color-scheme: light dark; /* follow the system; the default is light */
}
```

- `class="dark"`, or `color-scheme: dark`, makes the page or any part of it dark.
- To give part of a page its own seed, add `class="qui-theme"` to the element that sets `--qui-seed`.
- To replace a single color, set its `--md-sys-color-*` property.
- To change the seed from a script, call `element.style.setProperty("--qui-seed", color)`, which works
  under strict `style-src` policies.

## Entry points

| Entry                               | Purpose                           |
| ----------------------------------- | --------------------------------- |
| `@quanttrinh/qui`                   | All components and element types  |
| `@quanttrinh/qui/<tag>`             | One component                     |
| `@quanttrinh/qui/loader`            | Auto-loader                       |
| `@quanttrinh/qui/ssr`               | Stencil SSR module                |
| `@quanttrinh/qui/ssr-styles`        | Stylesheet links for SSR          |
| `@quanttrinh/qui/messages`          | `registerMessages()`              |
| `@quanttrinh/qui/runtime`           | `setQuiStylesHref()`              |
| `@quanttrinh/qui/types/<framework>` | Element types for a framework     |
| `@quanttrinh/qui/styles.css`        | Theme and component CSS           |
| `@quanttrinh/qui/css`, …            | Generated Panda helpers and types |

Stencil and Panda generate the other entries in `package.json`, and Panda apps that use
`designSystem` import several of them. Do not remove one because it looks unused.

## Development

```sh
aube run dev             # Stencil dev server
aube run build           # production build
aube run test            # all test projects, against the build
aube run test:unit       # or :integration, :browser, :smoke, :watch
```

`tooling/panda.ts` generates `styled-system` before Stencil reads the components, and keeps its
CSS current while the dev server runs. Stencil's `global-style` output publishes it as
`dist/assets/styles.css`, with the pre-hydration rules and each component's `globalStyle`.

Tests use `@stencil/vitest`:

- `*.unit.test.ts` — Node, including SSR against the built `dist/ssr`
- `*.integration.test.ts` — SSR and hydration in Chromium, Firefox and WebKit
- `*.browser.test.ts(x)` — Chromium, or all three browsers with `mise run test:browsers`
- `tests/**/*.smoke.browser.test.ts` — cross-browser smoke tests

Tests load the published files in `dist`, so build first. `mise run test` does that when
needed, and takes Vitest arguments: `mise run test -- --project browser qui-tabs`.

## Controllers and context

Components compose `ControllerHostMixin`; controllers take the host in their constructor
and register themselves. Context uses [`@lit/context`](https://lit.dev/docs/data/context/)
through `provideContext()` and `ContextPartController`; see
[`src/components/shared/context`](./src/components/shared/context/README.md).
