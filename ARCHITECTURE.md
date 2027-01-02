# Architecture

Why the library is built this way, and what was tried and rejected. Component usage lives in the READMEs next to the source. Paths are relative to `packages/qui/src/components` unless they start with `tooling` or `src`, which are relative to `packages/qui`.

## Components

- **Controllers:** behaviour lives in reactive controllers. `ControllerHostMixin` forwards the Stencil lifecycle to them and calls `super` in every hook. Mixins that create controllers (checkable, masked input, option control) go before it in `Mixin()`.
- **Context:** [`@lit/context`](https://lit.dev/docs/data/context/) finds the provider. `ContextProviderController` publishes a value and `ContextPartController` reads it. The accordion, radio and tabs controllers are themselves the context value. Parts render from `contextPart.selected` and register with `contextPart.register(inputs, ...)`.
- **State props:** a `value`, `checked` or `open` that is set always wins, and components never write to it. The full rule is in [the components README](packages/qui/src/components/README.md#state-props), tested in `shared/controlled-state.browser.test.tsx`.
- **Keyboard:** `RovingFocusRegistry` owns tab stops, arrow, Home and End keys, and reads direction from `:dir(rtl)`. It sorts once after each change, and a group's parts share one notification when they register together. Without both, 400 radios took 27 seconds to appear instead of 0.12.
- **Forms:** `FormController` owns the form value, validity, reset, restore and field state. `nativeControlValidity()` reuses the inner native control's validity and the browser's own localized message. A control without one borrows the message of a detached native control.
- **Masking:** `@maskito/core` loads on demand through `masked-input/maskito.ts`, and `qui-input` loads `mask-config` only when `mask` or `textCase` is set. `prepareInputMask()` is awaited before the first render so server and client format the same value. Unmasked `qui-input` saves about 3 kB gzip; masked pages pay about 0.7 kB for the extra chunks.
- **Option lists:** `OptionListController` wires the form, source, selection, window and navigation for select and combobox. Rows share one listener per event and read their data from `currentTarget`. A closed list renders no rows.
- **Custom option content:** the `optionrows` event lists the visible rows, and the app fills a slot for each. Any framework can render it, and page styles apply.
- **Imports that cost size:** import `OptionListController`, `OverflowController`, `PopoverController`, `OptionControlMixin` and `MaskedInputMixin` from their own files. Through the shared indexes they add about 1 kB to unrelated components.
- **No nested `qui-*` tags:** components share internal behavior through controllers and mixins (such as `PopoverController` for `qui-popover`, `qui-select`, `qui-combobox`, `qui-date-picker` and `qui-time-picker`) instead of rendering another `qui-*` element inside their shadow root, so standalone imports work without registering sibling tags and bundles share one chunk.
- **Dialog:** `qui-dialog` contains the native `<dialog>`. `syncDialog()` applies the open state and modality after each render or request.
- **Slider:** `qui-slider` uses native `<input type="range">` controls for pointer, keyboard, focus, accessibility, and form semantics; the browser draws the thumbs and the component draws only the track and fill. Vertical sliders use `writing-mode: vertical-lr; direction: rtl`, which native range inputs handle in all three test browsers. Range inputs use `pointer-events: none` with `pointer-events: auto` on their native thumb pseudo-elements so either thumb can be dragged. The `data-from` and `data-size` attributes let CSS `attr()` draw the fill before JavaScript loads.
- **Toggle group:** `qui-toggle-group` is the form-associated owner; `qui-toggle` exposes a native `<button>` with `aria-pressed` and registers it for roving focus. The group renders a 40px `surface-container-highest` tray with 12px outer corners and 3px padding around 34px toggles with concentric 9px corners.
- **Menu:** `qui-menu` uses a native `popover="auto"`, which closes on Escape and outside clicks. It returns focus itself, because the browser only does so for focus inside the shadow root. Chrome plans [native menu elements](https://chromestatus.com/feature/5206029088063488) for 162; recheck then before adding submenus or checkable items.
- **Navigation:** the links stay in the page and are styled with `::slotted()`. Page styles win over that, so the properties a CSS reset touches are `!important`. A group finds the current link with a `MutationObserver`, because Chromium does not support `:host(:has())`. Horizontal `qui-nav` and `qui-overflow` share `OverflowController` (imported directly so other components pay nothing), moving overflowing items to a named `overflow` slot inside a disclosure popover.
- **Popover:** keep `position-try-fallbacks` at five entries, because Chromium ignores the rest.
- **Tab panel:** `qui-tab-panel` observes every attribute on purpose. `href`, `contenteditable` and others decide whether its content can take focus. It has no `content-visibility`, whose placeholder height moved the page when the panel first appeared.

## Framework types

`src/framework-types` maps Stencil's generated `components.d.ts` to each framework's names, so new components and props need no work. Tests cover the mapped names, required props and events.

## Styles

- The document's `<link data-qui-styles>` is the only stylesheet setting. Server-rendered shadow roots clone the link so pages are styled without JavaScript; client-mounted shadow roots synchronously adopt one shared constructable `CSSStyleSheet` cached per `link.sheet` (falling back to cloning `<link>` while unloaded or cross-origin without CORS), avoiding client-side routing FOUC until browsers ship a [`<link>` that shares one stylesheet](https://github.com/whatwg/html/issues/10673).
- `styles.css` is a Stencil `global-style` output in `dist/assets`. Pre-hydration hiding rules (`:not(:defined):not(.hydrated)`) live in `quiPreset.globalCss` in `panda.config.ts` so both `styles.css` and consumer Panda `designSystem` builds include them automatically.
- `styles-entry.css` declares each layer in its own `@layer name;` statement, because a consumer's Panda plugin replaces a combined one with its own CSS.
- The theme is CSS in the Panda preset, so `styles.css` and a consumer's own Panda build both carry it. `light-dark()` stays unresolved in the custom properties, so `color-scheme` works on any part of a page. Registering them with `@property` would break that.
- `lch()` lightness is Material's tone, so fixed lightness keeps contrast for every seed. Hue and chroma differ slightly from Material's.
- `src/utilities/theme/color-roles.ts` is a hand-written list on purpose. A browser test keeps it in sync with Material's library, which is only a development dependency.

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
- **Stencil's `globalScript`:** it runs with the components' JavaScript, too late for server-rendered styles, and it cannot know the stylesheet's URL.
- **Stencil's `globalStyle` option:** the older form of the `global-style` output already in use.
- **Component `styleUrl` with Panda:** each component needs its own reset, tokens and utilities. That is 235 kB of CSS instead of 47 kB, before compression, and server rendering repeats it in every instance.
- **Pre-compiled shared Panda style objects:** keeping `css()` results in `shared/styles` and composing them with `cx()` emitted identical CSS and saved 3.3 kB raw across all standalone chunks, but the extra shared chunks grew single-component pages by 0.1–0.25 kB gzip (for example `qui-input` 2.41 to 2.67 kB) and saved only 0.3 kB gzip in total, because duplicated class strings already compressed well inside each chunk. Inline `css()` compositions stay.
- **A render function for option rows:** it ties the app to Stencil's `h`, and page styles cannot reach the shadow root. A function that fills an element needs a root for each row in React. The [community draft](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/slottable-request.md) sends one event for each row and more to remove them; one list needs neither.
- **Material's color library at runtime:** 20.5 kB for a theme that CSS derives from one property.
- **Stencil signals:** they cannot find an ancestor, so context stays. `signalBacking` grew the full library from 59.4 to 62.6 kB, and the button from 13.1 to 16.8 kB.
- **Manual slot assignment (`slotAssignment: "manual"`) for overflow:** declarative `shadowrootslotassignment="manual"` is not cross-browser Baseline and projects nothing before JavaScript runs, which breaks server-rendered output. Named `slot="overflow"` assignment keeps SSR working and preserves element identity.
- **`focusgroup` for arrow keys:** [only Chromium has it](https://web-platform-dx.github.io/web-features-explorer/features/focusgroup/), so `RovingFocusRegistry` stays.
- **Scroll-driven animations for the time picker's arrows:** `timeline-scope` made Chromium style every cell twice, so the popup opened about 30% slower. A scroll listener sets an attribute instead.
- **`referenceTarget`:** only Chromium supported it. ARIA element reflection works in every current browser.
- **Stencil's automatic JSX (`jsxImportSource`):** it only removes the `h` imports, and adds 0.1 kB to a button and 0.2 kB to the full library.
- **`@stencil/types-output-target`:** version 1.1.0 does not report missing required props, and its types do not work in Preact 11 or Solid 2. Recheck when both are fixed.
- **`@stencil/unplugin` for tests:** it compiles components from source, so the tests would not cover the published files.
- **Separate boxes for `qui-otp-input`:** several inputs break [message autofill](https://web.dev/articles/sms-otp-form), and boxes drawn over a hidden input need their own caret and selection, as in [`input-otp`](https://github.com/guilhermerodz/input-otp), which is only for React. `letter-spacing` on a monospace font puts one input's text in the cells with CSS alone. A screenshot test checks this, in case a browser changes how it places the spacing.
- **Built-in words with a registry or attributes for translation:** a registry is global state that the server must also share, and attributes repeat on every component. qui has no words instead: slots, the field's label and `Intl` cover them.
- **`-webkit-text-security` to show a password:** browsers ignore `none` on `type="password"`, and `disc` on a text input gives screen readers the password.
- **[nanopop](https://github.com/simonwep/nanopop) for popups in older browsers:** 0.7 kB instead of Floating UI's 6.5 kB, but it cannot slide or shrink a panel or follow scrolling, which small screens need. Only older browsers download Floating UI.
- **[`@oddbird/css-anchor-positioning`](https://github.com/oddbird/css-anchor-positioning):** a polyfill of the whole standard, 35.5 kB.
- **TanStack `virtual-core`:** about 12.4 kB. The library's own `list-window` stays.
- **A shared wrapper for `qui-input` and `qui-textarea`:** the form logic is already shared, and the remaining markup is too small to justify one.
- **`aube-lock.yaml`:** Renovate could not update it, so aube uses `pnpm-lock.yaml`.

## Known limits

- Firefox 162 misplaces popups when a section's `dir` differs from the page. One popover test is skipped there.
- Safari and iPhone are untested. The WebKit test browser is not the same as Safari.
