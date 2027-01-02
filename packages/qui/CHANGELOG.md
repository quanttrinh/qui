# @quanttrinh/qui

## 1.0.0-rc.4

### Patch Changes

- 52f346d: Eliminate unstyled flashes on client-side routing by adopting one shared constructable stylesheet from `<link data-qui-styles>` on client mounts, and move pre-hydration hiding rules into the Panda design system preset so extended Panda stylesheets include them automatically.
- 52f346d: Defer `qui-overflow` and horizontal `qui-nav` measurement until the shadow stylesheet finishes loading, preventing unstyled widths and gaps from being cached.
- 52f346d: Redesign `qui-toggle-group` as a 40px `surface-container-highest` concentric tray with 9px toggle buttons, equal-width vertical stacking, neutral disabled fills, and an invalid error ring.

## 1.0.0-rc.3

### Minor Changes

- d609faf: Add `<qui-overflow>` for responsive horizontal and vertical overflow of arbitrary controls, add `overflow="partial" | "all"` to horizontal `<qui-nav>` (morphing overflowed `<qui-nav-group>` panels into expandable sections), and add inline-side popover placements (`start-start`, `start-end`, `end-start`, `end-end`).
- 462cc7f: Remove `qui-card`. Use plain HTML with the surface tokens and Panda styles instead; the card was a presentational container with no behavior.
- 462cc7f: Add `<qui-slider>` with single and range values, horizontal and vertical orientation, pointer and keyboard input, and `qui-field` integration.
- 462cc7f: Add `<qui-toggle-group>` and `<qui-toggle>` for single or multiple toggle buttons in a fitted group.

### Patch Changes

- d609faf: Share `PopoverController` across `qui-popover`, `qui-select`, `qui-combobox`, `qui-date-picker`, and `qui-time-picker` instead of nesting `<qui-popover>` inside their shadow DOM, fixing standalone imports that did not also register `qui-popover`.
- 462cc7f: Give `qui-switch` the same 44px touch target and `required-indicator` part as `qui-checkbox`.

## 1.0.0-rc.2

### Minor Changes

- 410cb74: **Breaking:** `qui-popover` takes named sizes instead of pixels. `offset` and `padding` are `none`, `sm`, `md` or `lg`; `max-height` is `sm`, `md` or `lg`. For other sizes, set `--qui-popover-offset`, `--qui-popover-padding` or `--qui-popover-max-height` in CSS.
- e2852cc: Selected text uses the theme's `primary-container` color, on the page and in every component. To change it on the page, set `::selection` in your own CSS.
- e2852cc: The columns of the `qui-time-picker` popup have small arrow buttons to scroll, shown only while there is more on that side.

### Patch Changes

- 9a26cb2: Server-rendered `qui-otp-input`, `qui-textarea`, popups and option lists no longer have inline styles, which a strict `style-src` blocks.
- 9a26cb2: `focusControl()` works on a control that was just added to the page.
- 9a26cb2: Server-rendered `qui-textarea` includes its text, so it no longer appears or changes the height only once JavaScript loads.
- e2852cc: The `qui-time-picker` popup is shorter: it shows three rows instead of six and a half.

## 1.0.0-rc.1

### Minor Changes

- 3b79348: Add element types for Astro, Preact, React, Svelte and Vue at `@quanttrinh/qui/types/<framework>`.
- 3b79348: Remove `qui-icon`. Use a plain `<svg>` with `width="1em"`, `height="1em"` and `fill="currentColor"`, which looks the same and can hold any shape.
- 3b79348: qui no longer has words of its own, so apps have nothing to translate:
  
  - Form controls have the native `validity` and `validationMessage`, so an `invalid` listener can show its own errors.
  - `invalid` only shows an error. It no longer blocks the form or replaces the reason in `validity`.
  - `qui-input`: the button that shows a password is gone. Put your own in the `suffix` slot.
  - `qui-select` and `qui-combobox`: no default placeholder, empty or loading text. A list with nothing to show stays hidden.
  - `qui-date-picker`: `picker-label` is gone. The field's label names the button and the calendar.
  - `qui-number-input`: the up and down arrow keys step the number, and screen readers get a native-like spin button.
- 3b79348: Add `no-grouping` to `qui-number-input`, so a year shows as `2027` instead of `2,027`.
- 0c93049: Place popups correctly in browsers without the final version of CSS anchor positioning. They download Floating UI when a popup first opens; other browsers never do. The selected tab is readable in Safari before version 26.
- 3b79348: Use slots for visible text, and one name for screen reader labels:
  
  - `qui-checkbox`, `qui-switch` and `qui-radio`: put the text inside the element instead of in `label`.
  - `qui-nav-group`: use the `label` slot instead of the `label` attribute.
  - `qui-select`: use the `placeholder` and `empty` slots instead of `placeholder` and `empty-text`.
  - `qui-combobox`: use the `empty` and `loading` slots instead of `empty-text` and `loading-text`.
  - `label` on `qui-button` and `qui-nav`, and `dialog-label` on `qui-dialog`, are now `accessible-label`.
- 7c9698c: Add `qui-time-picker`, a time input to type in or pick from columns of hours and minutes. It shows a 12-hour or 24-hour clock to match the locale, and submits `HH:mm`.
- 3b79348: Controls work like native ones in forms, and events only reach the component that sent them:
  
  - `qui-number-input` and `qui-date-picker`: `value` in `valuechange` and `getValue()` are what the form submits, such as `1234.5` or `2026-03-04`, so they can go back into `value`. The text shown is `formattedValue`, which replaces `unmaskedValue`.
  - `qui-otp-input`: `valuechange` only has `value`.
  - Enter in a control submits the form, through its first submit button.
  - `qui-button` is a form control: a disabled `<fieldset>` disables it, `click()` on the element submits, and `preventDefault()` on a click stops the submit.
  - Setting `disabled` to `false` enables a control that has a `disabled` attribute.
  - `openchange`, `dismiss` and `dialogcancel` no longer bubble.
  - `qui-tabs` emits `tabchange` and `qui-accordion` emits `accordionchange` instead of `valuechange`. Neither bubbles.
  - `qui-select` and `qui-combobox`: `overscan` and `estimate-size` are gone.

### Patch Changes

- a392ad2: Load `qui-date-picker`, `qui-time-picker` and `qui-number-input` faster on pages with many of them.
- 3b79348: Selects, comboboxes, radio groups and incomplete dates use the browser's own message and language.
- 3b79348: Support Node 22.12 and newer again. 1.0.0-rc.0 required 26.15.1 by mistake.
- 3b79348: `qui-number-input` reports range, step and incomplete numbers in the browser's own words and language, instead of in English.
- 0c93049: Focus the `autofocus` content of a `qui-popover` that is open from the start.

## 1.0.0-rc.0

### Major Changes

- e5ab6c1: Move to Stencil v5, native browser features and the Fitted Panel design. Node 22.12 or newer is required to build.
  
  **Packages and imports**
  
  - `@quanttrinh/qui/shared/<tag>` is now `@quanttrinh/qui/<tag>`.
  - `@quanttrinh/qui/hydrate` is now `@quanttrinh/qui/ssr`, and the style helpers that were at `/ssr` are now at `/ssr-styles`.
  - `./register`, `./internal`, `./jsx` and the React, Solid and Preact type entry points are removed. Use the components as native custom elements.
  - `@quanttrinh/qui-server` and `@quanttrinh/qui-unplugin` are discontinued. Call Stencil's SSR from `@quanttrinh/qui/ssr`, and load components with `@quanttrinh/qui/loader`.
  - SSR options use Stencil's types: `HydrateRenderOptions` is now `SsrRenderOptions`, `beforeHydrate` and `afterHydrate` are now `beforeSsr` and `afterSsr`, and `clientHydrateAnnotations` is now `clientSsrAnnotations`.
  - `./theme` is removed, with `applyTheme()`, the Material scheme variants and the contrast option. Set `--qui-seed` in CSS instead, and `dark` or `color-scheme` for the scheme. On part of a page, add the `qui-theme` class.
  - `h`, `Fragment` and `VNode` are no longer exported. Import them from `@stencil/core`.
  - `./runtime` no longer exports the stylesheet attribute and selector constants.
  - `ComboboxInputValueChangeDetails` is renamed to `ComboboxInputDetails`. `FieldIds` and `RadioItemProps` are removed. `FieldApi` is smaller: read `field.state` instead of calling `field.disabled()` and similar.
  
  **Stylesheets**
  
  - The document's `<link data-qui-styles>` is the only stylesheet configuration, and only one link is used. `setQuiStylesHref()` and `withShadowStylesheet()` take one URL. `setQuiStylesHref()` marks or adds that link, and only affects components rendered after the call. `getQuiStylesHref()` and `resetQuiStylesHref()` are removed.
  - `injectShadowStylesheet()`, `injectDocumentStylesheet()` and the `data-qui-shadow-styles` attribute are removed. Render with `withShadowStylesheet()`.
  - `theme.css` is removed. `styles.css` contains the theme, and sets `color-scheme`.
  - `styles.css` also contains the rules that hide the content of closed or inactive components until they are defined.
  
  **State**
  
  - A `value`, `checked` or `open` prop that is set always wins, and components never write to it.
  - `qui-select`, `qui-combobox` and `qui-dialog` stay open or closed while `open` is set; user actions, `show()` and `close()` only emit `openchange`. Update `open` in response, or use `default-open`.
  - `qui-input` no longer replaces `value` with its masked or filtered form. Read it from `valuechange` or `getValue()`.
  - Resetting a form returns `qui-input` and `qui-textarea` to `value` when it is set, otherwise to `default-value`.
  
  **Props**
  
  - A boolean attribute is on whenever it is present, even as `="false"`. Options that defaulted to on are renamed or merged so that HTML can change them:
      - `qui-dialog`: `modal` is now `non-modal`. `closeOnEscape` and `closeOnInteractOutside` are now the native `closedby`, so a dialog can no longer close on outside clicks but not on Escape. `preventScroll` is removed; a modal dialog always locks scrolling.
      - `qui-popover`: `flip` is now `no-flip`. `closeOnEscape` and `closeOnOutsideClick` are removed; ignore `dismiss` instead.
      - `qui-select` and `qui-combobox`: `closeOnSelect` is now `keep-open`.
      - `qui-combobox`: `openOnChange` and `openOnClick` are now `open-on`, which is `input`, `click` or `manual`.
      - `loopFocus` is removed. Tabs and comboboxes wrap around at the ends, and selects do not.
      - `qui-input` and `qui-textarea`: `spellcheckHint` is now `no-spellcheck`.
  - `qui-checkbox`: `checked`, `default-checked`, `checkedchange` and `getChecked()` are only `true` or `false`. Use `indeterminate` for the third state. The type `CheckboxState` is removed.
  - `qui-input`: `maskExpression` is merged into `mask`. `input-mode-hint` no longer filters the text, and `min` is removed; use a mask or `qui-number-input`.
  - `qui-number-input`: `input-mode-hint` is replaced by `integer`. The virtual keyboard has a decimal separator unless `integer` is set.
  
  **Native behaviour**
  
  - The `textDirection` prop is removed. Set `dir` on the component or any ancestor.
  - `qui-field` no longer has `fieldId`, `rootId`, `controlId`, `labelId`, `errorTextId` or `helperTextId`, and `qui-input` and `qui-textarea` no longer have `inputId`. Parts are linked with ARIA element reflection, and ids you set are kept.
  - Internal `data-scope`, `data-part`, `data-focus*` and similar attributes are removed. Style internals with `::part()`.
  - Text inputs, textareas, checkboxes and switches report their native control's validation, so messages come from the browser in the user's language and a read-only text control is not reported as missing a value.
  - `qui-textarea` with `resize="auto"` grows with CSS `field-sizing` (Chrome 123, Safari 26.2, Firefox 152). If you override its padding through `::part(textarea)`, set `min-height` and `max-height` there too.
  - `qui-popover` uses CSS anchor positioning (Chrome 157, Safari 27, Firefox 162). `reposition()`, `--popover-anchor-width` and `--popover-available-height` are removed.
  - `qui-radio` moves `aria-invalid` to the `radiogroup`, and `qui-switch` has `role="switch"`.
  
  **Components**
  
  - `qui-dialog` contains the native `<dialog>`, and `qui-dialog-content` is removed. Remove that wrapper, add `slot="trigger"` to `<qui-dialog-trigger>`, and style `::part(dialog)` and `::part(content)` on `qui-dialog`. It closes through the native `closedby` attribute.
  - Number support moves from `qui-input` to the new `qui-number-input`. Replace `<qui-input input-type="number">` with it. It has no `max-length`, `min-length`, `input-pattern`, `mask`, `text-case` or `no-spellcheck`. Its `value` is the text shown, grouped in the locale's format; `unmaskedValue` in `valuechange` and the form value stay plain.
  - `optionRender` is removed from `qui-select` and `qui-combobox`, with the types `OptionRenderer` and `OptionRenderState`. Listen to `optionrows` and fill each row's slot instead. The check indicator now stays.
  - `qui-tabs` has one style, so `variant` and `TabsVariant` are removed. The `indicator` part moves from `qui-tab-trigger` to `qui-tab-list`, `qui-tab-trigger` hosts are flex items, and `--qui-tabs-list-color` replaces `--qui-tabs-list-border-color`.
  
  **Design**
  
  - The theme has a new muted accent and default seed, and neutral surfaces use new tones.
  - Buttons are flat and round on hover and press. `md` and `lg` have less padding, `lg` text is smaller, `tonal` uses the primary container, and `elevated` has no shadow.
  - Fields use the `outline` role for their border and show a 2px edge when focused or invalid.
  - `qui-accordion` items are separate panels. `--qui-accordion-border-color` is removed.
  - The `qui-switch` thumb has no check icon. `--qui-switch-thumb-icon-color` is removed.
  - `qui-radio` rows are as tall as `qui-checkbox` rows, and stacked radios have no gap between them.
  - Selected options use the primary color, option rows are 38px high including the gap, and `estimateSize` defaults to `38`.
  - The outlined card has a transparent background.

### Minor Changes

- e5ab6c1: Add new components, options and entry points.
  
  **New components**
  
  - `qui-date-picker`: a date input to type in the locale's order or pick from a calendar, with `min`, `max` and `first-day-of-week`. Values are `yyyy-mm-dd`.
  - `qui-otp-input`: a one-time code input with a cell for each character. It is one native input, so message autofill, paste and screen readers work.
  - `qui-menu` and `qui-menu-item`: a menu of actions that opens from a button.
  - `qui-nav`, `qui-nav-group` and `qui-nav-item`: links between pages, in a column or a row. Groups open in place or in a floating panel, and can hold any element.
  
  **Existing components**
  
  - `qui-accordion` has `heading-level`, so its triggers fit the page's outline. The default is still 3.
  - `qui-button` has a `destructive` variant, and `haspopup` and `expanded` for a button that opens something.
  - `qui-select` and `qui-combobox` send `optionrows` with the visible options, so any framework can render their content into slots.
  - `value` and `default-value` on `qui-select`, `qui-combobox` and `qui-accordion` also take one value, so they work in HTML.
  - `qui-popover` focuses slotted `autofocus` content when it opens.
  - Tabs that do not fit scroll.
  
  **Styling**
  
  - `qui-input` has the parts `prefix`, `suffix` and `visibility-trigger`, and `qui-card` has `title`, `description`, `content` and `actions`.
  - `--qui-radio-dot-color`, `--qui-popover-text-color` and `--global-font-body` set the radio dot, popover text and page font.
  - Transitions are instant under reduced motion.
  
  **Packages**
  
  - `@quanttrinh/qui/loader` loads each component when it first appears, for bundlers.
  - `ContextPartController`, `createContext()`, `provideContext()`, `consumeOnce()` and their types are exported for your own components. They use the `context-request` protocol through `@lit/context`.
  
  **Performance**
  
  - `qui-select` and `qui-combobox` render option rows only while open, so closed ones mount in about half the script time.

### Patch Changes

- 48df5ac: Fix a console error from `qui-textarea` when `showCount` is turned off.
- Update dependencies.
  
  - Update `@maskito/core` from `^5.6.1` to `^5.7.0`
  - Update `@stencil/core` from `^4.45.3` to `5.0.0-rc.27`
  - Update `@pandacss/compiler` from `2.5.0` to `2.8.0`
  - Update `@pandacss/dev` from `^2.5.0` to `^2.8.0`
  - Update `@pandacss/preset-base` from `^2.5.0` to `^2.8.0`
  - Update `@pandacss/preset-panda` from `^2.5.0` to `^2.8.0`
  - Update `@pandacss/transformer` from `2.5.0` to `2.8.0`
- e5ab6c1: Fix state, keyboard, layout and type problems.
  
  **State and forms**
  
  - `qui-radio-group`, `qui-switch` and `qui-checkbox` ignored clicks after a form reset or restore.
  - A radio in a controlled group looked checked after a click that did not change the value.
  - A disabled `<fieldset>` did not disable the native control inside a `qui-field`.
  
  **Keyboard**
  
  - Arrow, Home and End keys did not move between radios, a radio group had several tab stops, and tabs could not be reached with Tab when none was selected.
  - Escape in a popover also closed the dialog around it.
  
  **Dialogs, popovers and lists**
  
  - A modal dialog lost its modality when moved in the document while open, and cancelling a file picker inside it emitted `dialogcancel`.
  - Popovers and option lists ran past the window edge when neither side had room.
  - `qui-combobox` with an initial selection listed only the options that match its label.
  - `qui-select` kept its list's scroll position when its trigger closed it.
  
  **Layout and styling**
  
  - `orientation="horizontal"` had no effect on `qui-radio-group`.
  - The page below `qui-tabs` moved when the open panel first appeared.
  - Focus rings rendered at 0.5px instead of 2px, and invalid checkboxes, radios and switches lost their error border when checked.
  - Components ignored the page font, and disabled ones did not show the not-allowed cursor everywhere.
  - `prefix` and `suffix` content had no padding in server-rendered inputs.
  
  **Types**
  
  - The types of the `qui-field-*` parts imported a file that is not in the package.

## 0.9.3

### Patch Changes

- 91c0ffb: Keep field-required controls focusable when native validation runs.
  
  - Replace the callback-heavy `FormControllerOptions` with a single `FormState` and an optional validity builder. The controller now derives the submit value and default validity from that state.
  - Guard `setFormValue()` with `shallowEqual` on the raw value inputs, and always write validity. This keeps the hot path cheap while applying late validation anchors without a string signature.
  - Keep the JSON values array as restore state so empty and missing values stay distinct.
  - Cover field-required checkbox, input, switch, and textarea controls whose validity anchor appears after the first sync.

## 0.9.2

### Patch Changes

- b78734a: Keep form-associated checkable controls focusable during native constraint validation.
  
  - Use a shared invisible input overlay for checkbox, switch, and radio controls instead of clipping the native input to a 1px box. The overlay ignores pointer events so the visual control keeps its hover and cursor behavior.
  - Report the selected or first enabled native radio input as the radio group validation anchor, and refresh validity when radios register, unregister, or change disabled state.
  - Document that every form control's validation element must be focusable for `form.reportValidity()`.

## 0.9.1

### Patch Changes

- 794b442: Refactor context provider roots to notify subscribers without scheduling a root render, and drop the per-component context-only prop sets. Template props opt into renders through watchers.
- cfccdf1: Fix form integration for custom controls:
  
  - Reflect the `name` prop to a `name` attribute on input, checkbox, switch, radio group, select, and combobox so form-associated elements participate in `FormData` submission.
  - Make `qui-button` with `type="submit"` or `type="reset"` operate on its associated light-DOM form. The internal shadow button has no form owner, so this action is bridged explicitly. The `form` attribute is supported with native precedence, and submission is deferred so light-DOM click handlers can cancel it.
  - Keep multiple select and combobox form values in sync when the reflected `name` changes.

## 0.9.0

### Minor Changes

- 7657d5f: Refactor internal context notifications to use per-part selector snapshots. Providers notify without computing changed key sets, and parts skip re-renders when the context values they use are unchanged. The exported controller `requestUpdate`/`notifyUpdate` signatures no longer accept key sets.

### Patch Changes

- 19bf1b7: Refactor internal context providers into independent generic context stores. Context families no longer share a hardcoded component key union, and parts consume a context store directly.

## 0.8.0

### Minor Changes

- fa8ecf3: Add per-component color custom properties across the component library:
  
  - `qui-button` — container, label, outline, state-layer, and focus-ring colors.
  - Field family (`qui-input`, `qui-textarea`, `qui-select`, `qui-combobox`) — shared `--qui-field-*` properties for container, outline, hover outline, text, placeholder, focus ring, focus border, and error border.
  - `qui-field` — label, helper, and error-text colors.
  - Option lists (`qui-select`, `qui-combobox`) — listbox, option, highlighted option, selected option, empty state, and indicator colors.
  - `qui-checkbox`, `qui-switch`, `qui-radio` — checked, outline, thumb, label, error, and focus-ring colors.
  - `qui-tabs` — label, selected label, indicator, list border, panel text, and focus-ring colors.
  - `qui-accordion` — container, border, trigger, hover, indicator, content text, and focus-ring colors.
  - `qui-dialog` — surface, text, title, description, backdrop, and action colors.
  - `qui-card` — container and border colors.
  - `qui-popover` — surface and border colors.
  
  Every property falls back to the existing Material theme tokens, so existing themes are unchanged.
- fa8ecf3: Add public live-value getters for form controls: `getValue()` on input, textarea, select, combobox, and radio groups, plus `getChecked()` on checkbox and switch. These return the current uncontrolled or controlled value so consumers no longer need to inspect shadow DOM internals.
- fb20013: Add a `@quanttrinh/qui/theme` entry point with an `applyTheme()` helper and the existing runtime color helpers.
  
  `applyTheme({ source, variant, contrast, dark }, target?)` derives a Material scheme, writes every `--md-sys-color-*` property, and returns the resolved colors for reuse.

### Patch Changes

- fa8ecf3: Document every component and reactive controller in source-adjacent READMEs. Component docs follow a shared template covering tags, usage, properties, events, methods, slots, CSS parts, CSS custom properties, behavior, and related components; controller docs cover role, options, API, lifecycle, and notes. The package README now links to the component index instead of duplicating component-specific guidance.
- 8dd28dc: Refresh in-range dependency versions for Stencil, Rollup, PostCSS, parse5, and tooling.
- fa8ecf3: Improve rendering performance across the component library:
  
  - Scope context notifications to the values that changed, so accordion items, tabs, and radio groups only re-render affected parts.
  - Notify context subscribers without re-rendering prop-only container components.
  - Skip renders for props that only feed child context, native form state, positioning, or platform APIs.
  - Cache repeated ARIA relationship writes and tab-stop checks.
  - Avoid redundant auto-resize work and controller-driven registration renders.

## 0.7.1

### Patch Changes

- ce8a29d: Fix the published Panda preset and peer dependency metadata.
  
  The Panda preset bundled by `panda lib` no longer scans the consumer's
  `src/components` directory at runtime. A generated tag module is baked into the
  preset, so consumer projects keep the undefined-content guard without needing a
  matching source tree. The tag module is produced from the component source with
  Oxc's parser by the Stencil styles plugin, so it stays in sync with the component
  build without a separate generation step.
  
  Replace the `workspace:^` peer ranges in `@quanttrinh/qui-server` and
  `@quanttrinh/qui-unplugin` with concrete `@quanttrinh/qui` ranges. Bun publishes
  the workspace protocol literally, which made both packages impossible to resolve
  against a published `@quanttrinh/qui` release.
  
  Remove the ignored `exports` field from Stencil's generated hydrate
  `package.json` during `postbuild`. The file remains for CommonJS module-type
  resolution, but its nested `exports` field is ignored by Node and caused a
  publint warning.

## 0.7.0

### Minor Changes

- 1cb9681: Improve and align SSR/SSG stylesheet handling.
  
  `withShadowStylesheet()` now adds or reconciles the document-level stylesheet link before hydration, so components inject their own shadow-root links without a second document traversal. It exposes typed Stencil hydrate options and supports CSP nonces. Add `injectDocumentStylesheet()` for servers that manage their own document. Remove the unsupported `serializeShadowRoot: "scoped"` type option.
  
  Add `@quanttrinh/qui-server`, a Node-only server-first package. It normalizes `hydrateDocument()` to always return serialized HTML, exposes styled `renderToString()` and `renderPage()` helpers, collects rendered component tags, generates document shells, and adds `renderToStream()` for flushing a document shell before rendering. Keeping these helpers in a separate package avoids adding HTML parsing and server-only dependencies to the browser runtime. Add downstream framework integration documentation for Astro, Next.js, Remix, Nuxt, Express, and Koa.
  
  Add output-aware registration. Server results now include the rendered component list plus a static registration module and JSON manifest. `writeRegistrationManifest()` writes that manifest for the unplugin's new `virtual:qui/registration-manifest` build-time module, so components rendered from CMS data, Markdown, HTML strings, or other dynamic output are registered on the client alongside source-scanned tags.
  
  Move generic stylesheet URL resolution to the shared SSR/internal layer.
  
  Add an internal `@quanttrinh/qui/internal` entry point so the runtime, SSR helper, and unplugin share the same stylesheet marker, href normalization, primary-stylesheet detection, and URL resolution. The unplugin now exports `ensureStylesheetLinks()` and `ensureExternalStylesheetLinks()`, which mark matching links, insert missing links before `</head>`, and remove stale managed links. The unplugin's source extraction now uses Oxc's visitor API instead of a hand-rolled AST walker.
  
  Replace the custom module builder with `tsdown` for package builds, bundleless ESM output, and declaration generation. Server and unplugin builds use `tsdown.config.ts` files directly. They now fail on `publint` and `arethetypeswrong` package validation errors; the main package runs `publint` after its production build.
- 7d7b6d3: Replace `qui-input`'s `maskPattern` prop with `mask` and move input editing to `@maskito/core`.
  
  The new mask syntax supports compact `#` digit, `A` letter, `W` word, and `?` any-character tokens, plus `[ ... ]` character classes, fixed `{n}` repetition, and literal backslash escapes. A backslash always displays the next character literally, so `\A`, `\W`, `\#`, and `\?` render those characters instead of applying token semantics. Variable-width repeats are rejected until dynamic Maskito masks are added. A property-only `maskExpression` prop accepts a native Maskito mask for advanced JavaScript usage and is hidden from HTML attributes. Maskito now also owns text masking, number masking, text-case normalization, numeric/decimal character filtering, caret, paste, delete, undo, composition, controlled-value formatting, change events, and initial calibration.
  
  Number inputs now render as Maskito-managed text inputs instead of native `type="number"` controls. `min`, `max`, and `step` are validated by the component and participate in form constraint validation; `step="any"` still increments by one in the stepper. Grouped pasted values are normalized, locale-aware separators are resolved through `Intl.NumberFormat` with an optional `number-locale` override, and incomplete values such as `-` are accepted while editing and validated on blur.
  
  Limit `inputType` to Maskito-supported input types plus masked number: `text`, `search`, `tel`, `url`, `password`, and `number`. Remove the unsupported `email` input type and the email-only `multiple` prop.
- 1cb9681: Reorganize the build pipeline around a shared build config and async build helpers. Utility, theme, and style modules now expose focused entry points, Stencil output targets are gated for test and dev builds, and production type finalization runs automatically after the build.
  
  Replace component controller base classes with composable mixins (`ControllerHostMixin`, `FormControlMixin`, and `OptionControlMixin`), and extract dedicated field and field-part controllers. The public `ControllerHostBase` export is replaced by these mixins.
  
  Replace `qui-field`'s `elementIds` object prop with simple string props: `rootId`, `controlId`, `labelId`, `errorTextId`, and `helperTextId`. This makes every field id override usable as an HTML attribute and in SSR markup.
  
  Remove the function variant from `qui-popover`'s `anchor` prop. It now accepts only an `HTMLElement`; the previous sibling remains the default.
  
  Mark complex props as property-only with `attribute: null`: `items`, `optionRender`, `value`, and `defaultValue` on select/combobox, `value` and `defaultValue` on accordion, `filter` on combobox, and `anchor` on popover. Setting these through HTML attributes previously assigned a string to an array/object/function prop.
- 1cb9681: Reorganize shared component internals into focused `aria`, `context`, `controllers`, `dom`, `forms`, `option`, and `styles` modules, and move test utilities and smoke coverage under `tests/`. Controller state and comparison guards were simplified, and stricter type-aware linting plus shared tooling ignore patterns were enabled.
  
  The unplugin uses Oxc's synchronous parser for per-module transforms, which avoids async parsing overhead, and reads the shared stylesheet on demand so watch rebuilds pick up CSS edits.
- 1cb9681: Standardize reactive controllers around a self-registering Lit-style base class. Controllers now receive the component instance in their constructor, use `hostElement`, and schedule renders through `host.requestUpdate()`.
- 1cb9681: Streamline the build and theme tooling. Build paths are centralized, utility compilation runs as a Stencil output target, test and dev builds skip production-only outputs, type finalization runs automatically after production builds, and type checking now uses Oxlint's type-aware mode.
  
  Undefined-content components are discovered from `@undefinedContent` source markers, and the color/theme helpers build role records directly while removing redundant variable helpers.

### Patch Changes

- 1cb9681: Remove the extra left inset from `qui-input` when no prefix is slotted. Affix padding is now applied only when the prefix or suffix slot has content, so text starts at the normal input padding.
- 1cb9681: Add vertical padding to the select and combobox option list so the scrollbar no longer clips against the panel's rounded corners.
- 1cb9681: Enable the full Panda CSS lint ruleset and normalize component styles around its conventions. Styles now use token-backed values, shorthand properties, logical spacing, and shared text styles, and the public `qui-icon` and internal icon helpers share one SVG renderer while internal icons stay as lightweight VNodes.
  
  Move the package build tooling from `build/` to `tooling/` and keep the shared lint configuration in each package.
- 1cb9681: Move lint and formatter ignore configuration into package-level configs and remove the shared root ignore module. This is a tooling-only change with no runtime behavior changes.

## 0.6.0

### Minor Changes

- ce1e172: Generate React 19+, Solid, and Preact JSX declarations with `@stencil/types-output-target` and expose them as `@quanttrinh/qui/types/react`, `@quanttrinh/qui/types/solid`, and `@quanttrinh/qui/types/preact`. The package root also re-exports the generated component prop and custom event types so the framework declarations resolve from one entry point. The Preact declarations require Preact 10.28 or newer.
- 55a6238: Add a `url` input type and `multiple`, `keyboardHint`, and `spellcheckHint`
  props, allow `step="any"` for number inputs, default number inputs to
  `inputmode="numeric"`, strip non-digit characters when `inputModeHint="numeric"`,
  and keep numeric punctuation when `inputModeHint="decimal"`. Remove the `mask`
  object prop and `InputMask` type; use `maskPattern` instead.

### Patch Changes

- 4240263: Apply numeric and decimal filtering based on the effective input mode. Number
  inputs default to `numeric`, while other input types filter when
  `input-mode-hint` is set. Leading zeros are removed and repeated `-`, `.`, or
  `,` characters are collapsed.
- 8805334: Forward `min`, `max`, and `step` to the native number input so native constraint
  validation and keyboard stepping use the same bounds as the component steppers.

## 0.5.0

### Minor Changes

- 77e024e: Resolve and mark content-hashed component stylesheets, including SSR output.
  
  - Allow `styles.href` to be an async resolver that receives the Vite command, mode, base, HTML path, and build bundle, so content-hashed CSS assets can be marked without hard-coding the hash. The resolver context correctly distinguishes client and SSR builds.
  - Export `resolveStylesheetHrefs` and `markExternalStylesheetLinks` for SSR/SSG pipelines that render HTML outside Vite's `transformIndexHtml`. Resolved URLs include the Vite base, and the public helper validates malformed styles.
  - Cache the normalized configured stylesheet href list, query only `link[data-qui-styles]`, and ignore unrelated link mutations when invalidating discovered stylesheet URLs.
  - Export the `data-qui-styles` attribute and link selector from the runtime so SSR and test helpers share one definition instead of duplicating constants.
  - Widen the plugin peer range to `>=0.4.0 <0.6.0` so both packages remain installable after the minor release.

### Patch Changes

- 751162e: Hide composite component content in the global stylesheet until the custom
  elements are registered, preventing a flash of undefined light-DOM content
  before Stencil injects its hydrated styles.
  
  The rule only targets content that has no usable pre-upgrade state, uses
  `:not(:defined)` so it stops applying after registration, and excludes
  server-rendered hosts carrying Stencil's `hydrated` class. It is `!important`
  while undefined so consumer host `display` styles cannot re-expose the content.
  If the client bundle never loads, the affected content remains hidden.

## 0.4.0

### Minor Changes

- da80998: Split the bundler plugin into `@quanttrinh/qui-unplugin`, add external component stylesheet support, separate the document-only theme from shadow-root CSS, and flatten the hydrate output.
  
  - Add `Qui.vite({ styles: { href } })` for an existing app/component stylesheet without a blob URL. Vite marks a matching document link and applies its configured base. External mode is Vite-only and uses marked document links as the source of truth.
  - External styles do not import `theme.css` by default. Use `styles: { href, theme: true }` when the plugin should load the library theme.
  - Generate `theme.css` directly from the theme source. It is document-only, contains custom properties and `@property` registrations, has no `:host` fallback, and establishes canonical layer order.
  - Replace the root layer order declaration in generated `styles.css` with individual declarations so Panda does not re-expand dependency CSS.
  - Move the plugin to `packages/unplugin` as `@quanttrinh/qui-unplugin` with a compatible main-package peer range (`>=0.3.1 <0.5.0`). `@quanttrinh/qui/unplugin` is removed; install the plugin package and import it directly.
  - Move `@quanttrinh/qui` into `packages/qui` and make the repository root a private workspace.
  - Flatten the hydrate build output to `dist/hydrate/`.
  - Make the published runtime self-contained by inlining the DOM element check.
  
  This repository treats a minor release of a `0.x` package as the breaking-change signal.

## 0.3.1

### Patch Changes

- 440ec05: Expose Stencil's global HTML element declarations from the package root.
  
  Importing `@quanttrinh/qui` now loads `HTMLQui*Element` types and the
  `Components` namespace, so consumers no longer need to define custom
  `HTMLElement & { ... }` intersections for component elements. Shared component
  subpaths now also declare their `.d.ts` entry explicitly.

## 0.3.0

### Minor Changes

- 98b1d44: Add an accessible label for icon-only buttons.
  
  `qui-button` now accepts `label`, which is applied to the internal button or
  anchor. This gives icon-only controls a name that is exposed through the
  accessibility tree without adding visible text.
- 98b1d44: Improve cross-shadow-root accessibility wiring.
  
  - Target host elements for ARIA relationships instead of internal elements in
    sibling shadow roots.
  - Add shared context registries so field, accordion, tabs, dialog, and radio
    parts reconnect correctly after upgrades or re-renders.
  - Wire dialog titles/descriptions and tab/accordion trigger/content
    relationships across shadow boundaries.
  - Clear stale ARIA relationships when a related part is removed.
  - Keep textarea counter descriptions in sync when the counter is toggled.
  - Use ARIA element reflection for cross-shadow-root relationships; IDREF
    fallback remains for same-tree relationships.
- 98b1d44: Rename the public form-control focus method to `focusControl()`.
  
  `qui-input`, `qui-textarea`, `qui-select`, `qui-combobox`, `qui-checkbox`,
  `qui-switch`, and `qui-radio-group` expose `focusControl(options?)` instead of
  `focus(options?)`. This avoids colliding with the reserved
  `HTMLElement.focus()` method and makes the shadow-DOM focus target explicit.
  
  ```ts
  await input.focusControl();
  await select.focusControl({ preventScroll: true });
  ```
- 98b1d44: Split host layout from component visual styling.
  
  Host elements now use the document stylesheet only for layout, primarily
  `display`. Visual styles live on an internal `part="root"` element owned by the
  component shadow root.
  
  ```css
  qui-card {
    width: 100%;
    margin-block: 2rem;
  }
  
  qui-card::part(root) {
    background: white;
    padding: 2rem;
  }
  ```
  
  `qui-icon` exposes its visual box through `::part(icon)`. Tab triggers and
  panels use `display: contents` so their internal controls remain the layout
  items.
- 98b1d44: Render `qui-icon` from inline SVG instead of the Material Symbols font.
  
  `qui-icon` now accepts `path` and `viewBox` instead of `name`:
  
  ```html
  <qui-icon
    view-box="0 0 24 24"
    path="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z"
  ></qui-icon>
  ```
  
  The Material Symbols font is no longer required. `viewBox` defaults to
  `0 0 24 24`; Material Symbols paths can use `view-box="0 -960 960 960"`.
- 98b1d44: Remove the split CSS distribution.
  
  The package now ships a single shared component stylesheet. The `split`
  component entry points, `hydrate/split`, `base.css`, `split.css`, per-component
  split CSS, and the unplugin `strategy` option are removed.
  
  Consumers should use `@quanttrinh/qui/shared/*`, `@quanttrinh/qui/hydrate`,
  `theme.css`, and `styles.css`.
- 98b1d44: Add the `@quanttrinh/qui/runtime` stylesheet helpers.
  
  - `setQuiStylesHref()` configures one or more stylesheet URLs and updates
    existing shadow roots and marked document links.
  - `getQuiStylesHref()` returns the configured URL or the document
    `link[data-qui-styles]` fallback.
  - `ensureShadowStylesheet()` adds or reconciles the managed stylesheet link in a
    component shadow root.
  
  Calling `setQuiStylesHref([])` explicitly removes managed links and disables the
  document-link fallback. `resetQuiStylesHref()` clears the configuration for HMR
  and teardown flows. Document signposting is cached and invalidated when stylesheet links change, and
  data-only/host-only roots are skipped. These helpers support dynamically created
  components and SSR hydration without duplicating CSS in JavaScript.
- 98b1d44: Migrate all components to Shadow DOM.
  
  Every `qui-*` component now renders into an open shadow root. Internal DOM is
  no longer part of the light DOM, so consumers must use public `part` hooks or
  the component API instead of querying internal elements.
  
  - Remove the `innerClass` escape hatch. Use `::part(...)`, design tokens, or
    public props for customization.
  - Add missing `part="root"` hooks to card, input, and textarea.
  - Replace light-DOM internals in tests and examples with shadow-aware queries.
- 98b1d44: Add the `@quanttrinh/qui/ssr` entry point.
  
  `withShadowStylesheet()` injects an external `link[data-qui-styles]` into every
  `qui-*` shadow root emitted by Stencil's declarative shadow DOM output.
  
  ```ts
  import { renderToString } from "@quanttrinh/qui/hydrate";
  import { withShadowStylesheet } from "@quanttrinh/qui/ssr";
  
  const { html } = await renderToString(
    markup,
    withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
  );
  ```
  
  `injectShadowStylesheet()` is also exported for callers that already own the
  hydration document. Components that request shadow styles mark their host during
  SSR; data-only and host-only roots such as `qui-option`, `qui-dialog`, and the
  field helper/error/required parts receive no link. The README documents that
  cross-root ARIA wiring starts after hydration.
- 98b1d44: Make the unplugin configure shadow-root styles automatically.
  
  The generated `virtual:qui/styles` module now preserves an existing marked app
  stylesheet. When no stylesheet is configured, it creates one shared URL for the
  document and shadow roots instead of requiring a manual
  `link[data-qui-styles]`.
  
  Registration output is sorted alphabetically. Context parts retry when a
  provider is defined or upgraded later, so the plugin no longer maintains a
  separate provider-priority table. Use `styles: false` to keep full control of
  the combined app stylesheet or when a strict CSP blocks `blob:` stylesheets. HMR disposal removes the generated link
  and clears the runtime URL before the next module instance loads.

### Patch Changes

- 98b1d44: Expand browser coverage for the Shadow DOM release.
  
  - Run SSR/hydration smoke tests in Chromium, Firefox, and WebKit.
  - Assert Chromium accessibility-tree output and cross-browser role/name lookup
    for buttons, labelled icons, and icon-only buttons.
  - Cover tabs and accordion relationships in the cross-browser smoke suite,
    accepting either ARIA element reflection or the IDREF fallback.
  - Verify declarative shadow DOM styling, link retention, and hydration without
    fixed timing sleeps.
- 98b1d44: Make dialog scroll locking reference-counted.
  
  Multiple open modal dialogs now share a lock count, and scrolling is restored
  only when the last modal dialog closes or disconnects. Changing `modal` or
  `preventScroll` while a dialog is open also updates the native modality,
  document listeners, and scroll lock state. Queued close events from the
  modality switch are ignored once the dialog has reopened, and scroll locking is
  restored when an open dialog reconnects.
- 98b1d44: Activate checkable controls from field labels.
  
  Clicking a `qui-field-label` now focuses the registered control and activates
  checkable controls, so labels inside a field toggle checkboxes and switches.
  Text-like controls and select/combobox triggers are only focused; their menus
  are not opened by a label click. Disabled fields ignore label activation, and
  clicking an interactive element inside the label targets that element instead
  of the field control.
- 98b1d44: Allow form controls to update controlled properties during form reset and state restoration.
  
  `qui-input`, `qui-textarea`, `qui-radio-group`, `qui-checkbox`, and `qui-switch` now declare their internally updated `value` or `checked` prop as mutable. This removes Stencil mutability warnings without changing their public API.
- 98b1d44: Keep test-only declarations out of published types.
  
  `dist/types` no longer contains declarations for tests, test utilities, or
  Vitest setup. Stencil now uses a build-only `tsconfig.build.json`.
- 98b1d44: Share one Panda driver across stylesheet generation and source transforms.
  
  - Reuse a single main Panda compiler for `styles.css` and
    `@pandacss/transformer`.
  - Generate `theme.css` with a dedicated theme driver.
  - Keep the synchronous codegen bootstrap required by Stencil, then use the
    shared driver for CSS and watch updates.
  - Remove the unused Panda Rollup CSS asset and repeated `panda cssgen`
    subprocesses.
- 98b1d44: Separate test builds from demo and package outputs.
  
  - Exclude test files, test utilities, and Vitest configuration from Stencil
    builds and dev watch.
  - Build the test lazy loader into `.stencil-test` only when
    `NODE_ENV=test`.
  - Keep the `www` output for the demo and development server only.
  - Split integration, browser, and smoke tests into dedicated Vitest projects and
    declare Playwright directly.
- 98b1d44: Document the SSR streaming behavior.
  
  Stencil's `streamToString()` currently fully renders and buffers the document
  before yielding a single chunk. `withShadowStylesheet()` works with that API,
  but `renderToString()` remains the recommended path when diagnostics are
  needed. Added coverage for the buffered streaming path.
- 98b1d44: Harden tabs and accordion ARIA and keyboard behavior.
  
  - Clear stale `aria-controls` and `aria-labelledby` relationships when related
    parts are removed.
  - Order roving focus by document position instead of registration order.
  - Avoid redundant blur updates when focus moves between triggers.
  - Account for focusable descendants inside nested shadow roots before adding a
    tab panel to the tab order.
  - Recalculate panel tab stops after render and again after the first paint, so
    nested custom elements can attach their shadow roots without a transient tab
    stop or Stencil state-during-render warnings.
- 98b1d44: Fix unplugin source injection for MDX and Astro.
  
  - Inject the virtual registration import after MDX frontmatter, including empty,
    CRLF, trailing-whitespace, and end-of-file frontmatter blocks.
  - Leave Astro pages untouched; use the explicit registration script for native
    Astro templates.

## 0.2.1

### Patch Changes

- fc18cef: Render a required indicator for required checkboxes.
  
  `qui-checkbox` now shows the same red `*` marker as field labels when
  `required` is set directly or inherited from a wrapping `qui-field`. The
  indicator is hidden otherwise and is exposed through the `required-indicator`
  part for styling.
- a60c063: Avoid collisions with the native `Element.part` property.
  
  The context-part controllers were stored in a field named `part`. The field
  helper text, error text, and required indicator render a `part` attribute on
  their host element, which shadows that field with the native `DOMTokenList`.
  Component lifecycle hooks then failed with
  `this.part.hostDidLoad is not a function`.
  
  Rename the internal controller to `contextPart` across all context-part
  components for consistency and to prevent future host-attribute collisions.

## 0.2.0

### Minor Changes

- a24b411: Add case normalization to `qui-input`.
  
  - Add the `textCase` property with `none`, `uppercase`, and `lowercase` modes.
  - Normalize initial, controlled, typed, and pasted values before masking, so
    form values and `valuechange` details use the same case.
  - Preserve the caret when case mapping changes the value length.
  - Re-apply masks from the raw value so changing `textCase` or the mask does not
    consume literal digits or letters.
  - Only restore the caret for input types that support the selection API.
  - Set the inner input's native `autocapitalize` hint from `textCase`, with an
    `autocapitalizeHint` override. `number` inputs do not derive a hint from
    `textCase`.
  - Document CSS `::part(input)` for display-only casing that should not change
    the submitted value.
- a515e79: Add `qui-textarea`.
  
  - Multi-line form-associated text control with `value`, `defaultValue`, validation,
    reset, and state restoration.
  - Inherits `qui-field` ids, labels, helper text, error text, and disabled,
    read-only, required, and invalid state.
  - Supports `rows`, native `resize="vertical"`, `resize="none"`, and auto-growth
    with `resize="auto"` plus an optional `maxRows` cap.
  - Adds an optional character counter with `showCount`, including `current/max`
    when `maxLength` is set.
  - Emits `valuechange` with the current value.

### Patch Changes

- febc83d: Simplify context part lifecycles.
  
  - Add a shared `consumeContextPart` helper for attach, retry, subscription, and
    teardown handling.
  - Migrate the accordion, tabs, dialog, field, and radio parts to the helper.
  - Remove unused accordion context members and centralize item disabled state.
- febc83d: Fix context parts that failed to attach when custom elements were registered child-first.
  
  - Sort unplugin registrations so context providers are defined before the parts
    that consume them.
  - Notify waiting parts when a provider registers, so accordion, tabs, dialog,
    field, and radio parts attach regardless of custom element definition order.
- 6c314f6: Align inline icon SVGs with Material Symbols Rounded.
  
  - Replace the classic Material Icons paths for `check`, `remove`, `add`,
    `visibility`, `expand_more`, and `unfold_more` with the official Material
    Symbols Rounded geometry.
  - Update `visibility_off` to the current Google Fonts rounded path.
  - Render every inline icon from the shared `0 -960 960 960` Material Symbols
    canvas so they visually match the `qui-icon` font.

## 0.1.0

### Minor Changes

- 90ae75a: Overhaul the package with local controllers, SSR/SSG hydration, per-component
  registration, and an auto-registration unplugin.
  
  - Replace the Zag integrations for checkbox, switch, radio group, tabs, and
    accordion with local controllers.
  - Ship shared and split hydrate modules at `@quanttrinh/qui/hydrate` and
    `@quanttrinh/qui/hydrate/split`.
  - Inline the Stencil client runtime in the custom-elements build
    (`externalRuntime: false`) so server-rendered markup hydrates without being
    duplicated.
  - Add `@quanttrinh/qui/register` with static `defineComponents()` registration.
  - Add `@quanttrinh/qui/unplugin` for Vite, Rollup, Webpack, Rspack, and esbuild.
    It uses Oxc's AST to find used `qui-*` tags, ignores tags in strings and
    comments, falls back to lexical scanning for Astro/MDX, and injects static
    shared or split registration and CSS.
  - Make form, field, option, dialog, and popover internals SSR-safe by gating
    browser-only work with `Build.isServer` / `Build.isBrowser` and using
    tag-based DOM guards instead of concrete element constructors.
  - Rename the build environment variable from `MD3_STYLE_STRATEGY` to
    `STYLE_STRATEGY`, and add standalone builds for utilities and the unplugin.
  - Add unit and browser Vitest coverage and run both in CI with cached Playwright
    Chromium.
  - Rewrite the README around the shared/split distributions, hydration,
    registration, the unplugin, and testing.
  
  The shared build exports remain at `@quanttrinh/qui` and
  `@quanttrinh/qui/shared/*`; the split build remains at `@quanttrinh/qui/split`
  and `@quanttrinh/qui/split/*`.
- 09cc6b1: Speed up auto-registration discovery.
  
  - Skip AST parsing for modules that cannot contain a static `qui-*` tag.
  - Use unplugin v3 hook filters so unrelated modules, virtual modules, and
    dependencies never reach the resolve, load, or transform handlers.
  - Cache component extraction per module and invalidate it when the source
    changes.
  - Emit boundary-resolution source maps without embedded source content.
  - Traverse the Oxc AST iteratively to avoid deep recursion on large modules.
- 09cc6b1: Upgrade the auto-registration plugin to `unplugin` v3.
  
  - Update `unplugin` from `^2.3.11` to `^3.4.0`.
  - Require Node.js `^20.19.0 || >=22.12.0`, matching unplugin v3's ESM-only
    support matrix.
  - Keep AST extraction on Oxc; the plugin does not use unplugin's optional
    `this.parse` helper, so v3's removal of the bundled Acorn parser does not
    change tag detection.
