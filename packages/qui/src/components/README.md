# Components

Every component lives in its own folder with a README covering tags, usage,
properties, events, methods, slots, CSS parts, CSS custom properties, and
behavior. Composite widgets keep related tags in the same folder.

## Index

| Folder                                             | Tags                                                                        | Summary                                          |
| -------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------ |
| [`qui-accordion`](./qui-accordion/README.md)       | `qui-accordion`, `-item`, `-trigger`, `-content`                            | Expandable sections                              |
| [`qui-button`](./qui-button/README.md)             | `qui-button`                                                                | Button and anchor                                |
| [`qui-card`](./qui-card/README.md)                 | `qui-card`                                                                  | Card container                                   |
| [`qui-checkbox`](./qui-checkbox/README.md)         | `qui-checkbox`                                                              | Form-associated checkbox                         |
| [`qui-combobox`](./qui-combobox/README.md)         | `qui-combobox`                                                              | Filterable, virtualized option list              |
| [`qui-dialog`](./qui-dialog/README.md)             | `qui-dialog`, `-trigger`, `-title`, `-description`, `-actions`, `-close`    | Native dialog composition                        |
| [`qui-field`](./qui-field/README.md)               | `qui-field`, `-label`, `-helper-text`, `-error-text`, `-required-indicator` | Label/validation composition                     |
| [`qui-input`](./qui-input/README.md)               | `qui-input`                                                                 | Single-line text input with masks and filters    |
| [`qui-date-picker`](./qui-date-picker/README.md)   | `qui-date-picker`                                                           | Date input with a mask and a calendar            |
| [`qui-time-picker`](./qui-time-picker/README.md)   | `qui-time-picker`                                                           | Time input with a mask and a list of times       |
| [`qui-toggle-group`](./qui-toggle-group/README.md) | `qui-toggle-group`, `qui-toggle`                                            | Single or multiple toggle buttons                |
| [`qui-menu`](./qui-menu/README.md)                 | `qui-menu`, `-item`                                                         | Menu of actions                                  |
| [`qui-nav`](./qui-nav/README.md)                   | `qui-nav`, `-group`, `-item`                                                | Links between pages                              |
| [`qui-number-input`](./qui-number-input/README.md) | `qui-number-input`                                                          | Number input with locale formatting and stepping |
| [`qui-option`](./qui-option/README.md)             | `qui-option`                                                                | Option data for select/combobox                  |
| [`qui-otp-input`](./qui-otp-input/README.md)       | `qui-otp-input`                                                             | One-time code input                              |
| [`qui-overflow`](./qui-overflow/README.md)         | `qui-overflow`                                                              | Responsive row or column with overflow popover   |
| [`qui-popover`](./qui-popover/README.md)           | `qui-popover`                                                               | Controlled top-layer popover                     |
| [`qui-radio`](./qui-radio/README.md)               | `qui-radio-group`, `qui-radio`                                              | Radio group                                      |
| [`qui-select`](./qui-select/README.md)             | `qui-select`                                                                | Virtualized select                               |
| [`qui-slider`](./qui-slider/README.md)             | `qui-slider`                                                                | Single or range slider                           |
| [`qui-switch`](./qui-switch/README.md)             | `qui-switch`                                                                | Form-associated switch                           |
| [`qui-tabs`](./qui-tabs/README.md)                 | `qui-tabs`, `-list`, `-trigger`, `-panel`                                   | Tabs composition                                 |
| [`qui-textarea`](./qui-textarea/README.md)         | `qui-textarea`                                                              | Multi-line input, auto-growth, counter           |

Controller documentation lives in
[`shared/controllers`](./shared/controllers/README.md).

## Theming

There are three styling layers, from broadest to narrowest:

1. **Material tokens** — set `--md-sys-color-*` properties on `:root` or a
   themed subtree. They inherit into every shadow root. `--qui-seed` and `.dark`
   change all of them at once; see [Theme](../../README.md#theme).

    ```css
    .brand {
        --md-sys-color-primary: #006a6a;
        --md-sys-color-on-primary: #fff;
    }
    ```

2. **Component custom properties** — per-instance or per-subtree hooks
   documented in each component README. For example, `qui-button` exposes
   `--qui-button-container-color`, `--qui-button-label-color`,
   `--qui-button-outline-color`, `--qui-button-state-layer-color`, and
   `--qui-button-focus-ring-color`.

    ```css
    .danger {
        --qui-button-container-color: #b3261e;
        --qui-button-label-color: #fff;
    }
    ```

    In CSS, use emitted variables such as `var(--md-sys-color-primary)`. In
    JavaScript/TypeScript, resolve Panda token keys with
    `import { token } from "@quanttrinh/qui/tokens"` and
    `token("colors.primary")`.

    The field family shares `--qui-field-*` properties across `qui-input`,
    `qui-number-input`, `qui-date-picker`, `qui-time-picker`, `qui-otp-input`, `qui-textarea`, `qui-select`, `qui-combobox`, and `qui-field`, so a form or
    field wrapper can theme all of its controls at once.

3. **CSS parts** — target an internal element directly with `::part(name)`.
   Direct declarations work; attribute selectors after `::part()` are not
   matched, so use custom properties for variant-specific theming.

    ```css
    qui-button::part(button) {
        letter-spacing: 0.02em;
    }
    ```

Panda’s internal `--colors-*` aliases are implementation details. Set the
Material tokens for app theming and the documented component properties for
per-instance colors.

## Text

qui has no words of its own, so there is nothing to translate in it.

- **Visible text is a slot**, so it can also hold an icon or other markup. The `placeholder` of a
  text input is an attribute, because the native one only takes text.
- **`accessible-label` is only for screen readers.** It names a button, navigation or dialog
  that has no visible name.
- **`label` on an option is its plain text**, for search and the selected value. It defaults to the
  text inside `qui-option`.

## Icons

Use a plain `<svg>`, from any icon package. This one follows the size and color of the text around it:

```html
<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">
    <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z" />
</svg>
```

`aria-hidden` suits an icon next to text or in a button with an `accessible-label`. An icon on its own
needs a name instead: `role="img" aria-label="Add"`.

## Boolean props

A boolean attribute works as in native HTML: present is on, absent is off, and its
text does not matter, so `disabled="false"` is still disabled. Every boolean prop
therefore defaults to off and is named for the less common case, such as
`non-modal` or `keep-open`. `open` and `checked` have a third state; see below.

## Events

`valuechange`, `inputvaluechange` and `checkedchange` bubble, like the native `input` event, so a form
can listen for all of its controls. Every other event stays on the component that sent it.

## Submitting with Enter

Enter in a text input, checkbox, switch or radio submits the form, as with native controls: it clicks
the first submit button, and does nothing if that button is disabled. Without one, it submits a form
that has a single field. Call `preventDefault()` on `keydown` to stop it.

## State props

`value`, `checked` and `open` follow one rule: a prop you set wins, and the
component never writes to it. User actions then only emit the change event;
update the prop in response. Form reset and restore only change internal state.

- In HTML, `open` or `checked` holds the state on. Holding it off needs
  JavaScript: `element.open = false`.
- For a control that manages itself, leave the prop unset and use
  `default-value`, `default-checked` or `default-open`.
- After `open` or `checked` is set, the state no longer changes on its own. Set
  the prop to `undefined` to hand it back.
- **Text entry is the exception.** Like a native `<input>`, `qui-input`,
  `qui-number-input`, `qui-date-picker`, `qui-time-picker`, `qui-otp-input` and `qui-textarea` accept typing while `value` is set. Setting a new `value`
  replaces the text, and a form reset returns to `value`. To keep text and prop
  in step, copy `value` from `valuechange` back to `value`.
- When a mask or filter changes a supplied `value`, the inputs show and emit the
  result but leave the prop as it was.

Set properties from JavaScript after the element's first render. Values set
earlier can be lost, or leave server-rendered markup out of date:

```ts
await customElements.whenDefined("qui-select");
await select.componentOnReady();
select.value = ["pro"];
```

## Reading current values

Controlled `value` / `checked` props stay unset for uncontrolled controls, so
read the live value with component methods instead of reaching into shadow DOM:

```ts
const input = document.querySelector("qui-input");
await input.getValue(); // what the form submits

const checkbox = document.querySelector("qui-checkbox");
await checkbox.getChecked(); // true | false
```

| Method         | Components                                                                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getValue()`   | `qui-input`, `qui-number-input`, `qui-date-picker`, `qui-time-picker`, `qui-otp-input`, `qui-textarea`, `qui-select`, `qui-combobox`, `qui-radio-group`, `qui-slider`, `qui-toggle-group` |
| `getChecked()` | `qui-checkbox`, `qui-switch`                                                                                                                                                              |

Both read the live control state, including uncontrolled edits. `getValue()`
returns the value used for form submission.

## Forms

`qui-checkbox`, `qui-switch`, `qui-radio-group`, `qui-input`, `qui-number-input`, `qui-date-picker`, `qui-time-picker`, `qui-otp-input`, `qui-textarea`,
`qui-select`, `qui-combobox`, `qui-slider`, and `qui-toggle-group` are
form-associated custom elements. They support:

- form values and reset
- `required`, `invalid`, `disabled`, and `readOnly`
- `qui-field` inheritance
- state restoration
- native form validation

Register every tag used by the form. Composite components need all tags in their
composition registered; a dialog page, for example, needs the root, trigger,
title, description, actions, and close definitions.

## Errors

Every form control has the native `validity` and `validationMessage`, and fires the native `invalid`
event. Use them to show errors in your own words:

```js
form.addEventListener(
    "invalid",
    (event) => {
        event.preventDefault(); // Hides the browser's own message.
        const { name, validity } = event.target;
        showError(name, validity.valueMissing ? "Fill in this field." : "Check this field.");
    },
    { capture: true }, // `invalid` does not bubble.
);
```

- Show the text in `qui-field-error-text` and set `invalid` on the `qui-field`.
- `invalid` only shows an error, and does not change `validity` or block the form. Clear it when the
  value changes.
- Hiding the browser's message also stops it from focusing the first control with an error. Call
  `focusControl()` on it. It also works on a control you just added, and waits for it to load.
- Without a listener, the browser shows `validationMessage` in its own language.

## Field composition

`qui-field` owns label wiring and the disabled, read-only, required and invalid state.
Descendant controls consume the field through a DOM context:

```html
<qui-field id="email" required>
    <qui-field-label>Email</qui-field-label>
    <qui-input autocomplete="email" placeholder="you@example.com"></qui-input>
    <qui-field-helper-text>We never share it.</qui-field-helper-text>
</qui-field>
```

Use one field per control. See [`qui-field`](./qui-field/README.md) for the part
components.
