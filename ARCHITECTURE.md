# Architecture

Why the library is built this way, and what was tried and rejected. Component usage lives in the READMEs next to the source. Paths are relative to `packages/qui/src/components` unless they start with `tooling` or `src`, which are relative to `packages/qui`.

## Components

- **Controllers:** behaviour lives in reactive controllers. `ControllerHostMixin` forwards the Stencil lifecycle to them and calls `super` in every hook. Mixins that create controllers (checkable, masked input, option control) go before it in `Mixin()`.
- **Context:** [`@lit/context`](https://lit.dev/docs/data/context/) finds the provider. `ContextProviderController` publishes a value and `ContextPartController` reads it. The accordion, radio and tabs controllers are themselves the context value. Parts render from `contextPart.selected` and register with `contextPart.register(inputs, ...)`.
- **State props:** a `value`, `checked` or `open` that is set always wins, and components never write to it. The full rule is in [the components README](packages/qui/src/components/README.md#state-props), tested in `shared/controlled-state.browser.test.tsx`.
- **Keyboard:** `RovingFocusRegistry` owns tab stops, arrow, Home and End keys, and reads direction from `:dir(rtl)`.
- **Forms:** `FormController` owns the form value, validity, reset, restore and field state. `nativeControlValidity()` reuses the inner native control's validity and the browser's own localized message.
- **Option lists:** `OptionListController` wires the form, source, selection, window and navigation for select and combobox. Rows share one listener per event and read their data from `currentTarget`. A closed list renders no rows.
- **Imports that cost size:** import `OptionListController`, `OptionControlMixin` and `MaskedInputMixin` from their own files. Through the shared indexes they add about 1 kB to unrelated components.
- **Dialog:** `qui-dialog` contains the native `<dialog>`. `syncDialog()` applies the open state and modality after each render or request.
- **Popover:** keep `position-try-fallbacks` at five entries, because Chromium ignores the rest.
- **Tab panel:** `qui-tab-panel` observes every attribute on purpose. `href`, `contenteditable` and others decide whether its content can take focus.

## Styles

- The document's `<link data-qui-styles>` is the only stylesheet setting. Each component links the same file in its shadow root, so server-rendered pages are styled without JavaScript.
- `styles.css` and `theme.css` are Stencil `global-style` outputs in `dist/assets`. A component that hides slotted content until it is defined declares that rule with `@Component({ globalStyle })`.
- `styles-entry.css` and `theme-entry.css` declare each layer in its own `@layer name;` statement, because a consumer's Panda plugin replaces a combined one with its own CSS.
- `src/utilities/theme/color-roles.ts` is a hand-written list on purpose. The published Panda preset needs it without loading Material's runtime code, and Material's `allColors` depends on the spec version. A browser test keeps it in sync.

## Build

- `tooling/panda.ts` runs Panda inside Stencil's build. It watches Panda's config files itself, because Stencil does not bundle when only those change.
- `build` clears `dist` first. Stencil documents that it empties `collection`, but rc.27 leaves files of deleted components there and in `types`.
- Tests load `dist/standalone` and `dist/ssr`, the files that are published. The dev server uses `www` and leaves `dist/standalone` alone.
- `jsMinifier: "terser"` adds about 6 seconds to a build. In an app, one button drops from 14.4 to 13.4 kB and the full library from 61.4 to 59.3 kB.

## Stencil workarounds

Stencil v5 is a release candidate, pinned to an exact version. Recheck these on each upgrade; all were seen in rc.27.

- **Dropped constructor arguments:** a subclass without its own constructor gets an empty one in the lazy build. Give it an explicit constructor, as `RovingFocusRegistry` does.
- **Lost early properties:** a property set before its element is defined is dropped, because native class fields overwrite it, and `useDefineForClassFields: false` breaks the mixins. One set before the first client render leaves stale server-rendered attributes. Callers wait for `componentOnReady()`.
- **No server-side `ReactiveControllerHost`:** `@stencil/core/runtime/server` does not export it, so the SSR build fails. It could replace most of `ControllerHostMixin` once it does.
- **No re-render from signals:** reading a signal in `render()` does not subscribe the component.

## Removed for good

The owner had these removed. Use the replacement:

| Removed                                     | Use instead                  |
| ------------------------------------------- | ---------------------------- |
| `Symbol.for` style globals                  | The marked stylesheet link   |
| Tag-name guards for DOM elements            | `instanceof`                 |
| ARIA id fallbacks and caches                | ARIA element reflection      |
| `UNUSED` controller wrappers                | The controller itself        |
| Provide and clear wrappers for each context | `ContextProviderController`  |
| A `LIST_KEY` list and trigger checks by tag | The native event and element |

## Considered and rejected

Sizes are gzip, measured in December 2026.

- **Stencil's `inject: "client"` or `"all"`:** embeds the CSS in JavaScript. A page with one button grew from 13.6 to 27.7 kB.
- **Stencil signals:** they cannot find an ancestor, so context stays. `signalBacking` grew the full library from 59.4 to 62.6 kB, and the button from 13.1 to 16.8 kB.
- **`referenceTarget`:** only Chromium supported it. ARIA element reflection works in every current browser.
- **Stencil's automatic JSX (`jsxImportSource`):** it only removes the `h` imports, and adds 0.1 kB to a button and 0.2 kB to the full library.
- **`@stencil/unplugin` for tests:** it compiles components from source, so the tests would not cover the published files.
- **TanStack `virtual-core`:** about 12.4 kB. The library's own `list-window` stays.
- **A shared wrapper for `qui-input` and `qui-textarea`:** the form logic is already shared, and the remaining markup is too small to justify one.
- **`aube-lock.yaml`:** Renovate could not update it, so aube uses `pnpm-lock.yaml`.

## Known limits

- Firefox 162 misplaces popups when a section's `dir` differs from the page. One popover test is skipped there.
- Safari and iPhone are untested. The WebKit test browser is not the same as Safari.
