---
"@quanttrinh/qui": major
---

Move to Stencil v5, native browser features and the Fitted Panel design. Node 22.12 or newer is required to build.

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
