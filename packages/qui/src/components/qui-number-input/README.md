# `qui-number-input`

Form-associated number input with locale formatting, increment and decrement
buttons, and range and step validation. Inside `qui-field`, it inherits the
field's state and label.

## Tags

| Tag                | Summary                      |
| ------------------ | ---------------------------- |
| `qui-number-input` | Form-associated number input |

## Usage

```html
<qui-field id="quantity">
    <qui-field-label>Quantity</qui-field-label>
    <qui-number-input name="quantity" default-value="1" min="0" max="10"></qui-number-input>
</qui-field>

<qui-number-input number-locale="de-DE" step="any">
    <span slot="suffix">€</span>
</qui-number-input>
```

## Properties

| Tag                | Property       | Attribute       | Type                | Default        | Description                                                            |
| ------------------ | -------------- | --------------- | ------------------- | -------------- | ---------------------------------------------------------------------- |
| `qui-number-input` | `value`        | `value`         | `string \| number`  | —              | Text to show; see [state props](../README.md#state-props)              |
| `qui-number-input` | `defaultValue` | `default-value` | `string \| number`  | —              | Initial value for uncontrolled use                                     |
| `qui-number-input` | `name`         | `name`          | `string`            | —              | Form field name                                                        |
| `qui-number-input` | `placeholder`  | `placeholder`   | `string`            | —              | Placeholder text                                                       |
| `qui-number-input` | `autocomplete` | `autocomplete`  | `string`            | —              | Autocomplete hint                                                      |
| `qui-number-input` | `keyboardHint` | `keyboard-hint` | `InputEnterKeyHint` | `""`           | Native `enterkeyhint`                                                  |
| `qui-number-input` | `integer`      | `integer`       | `boolean`           | `false`        | Allow only whole numbers                                               |
| `qui-number-input` | `noGrouping`   | `no-grouping`   | `boolean`           | `false`        | Leave out thousands separators, for years and codes                    |
| `qui-number-input` | `numberLocale` | `number-locale` | `string`            | browser locale | Locale for number formatting and parsing                               |
| `qui-number-input` | `invalid`      | `invalid`       | `boolean`           | `false`        | Marks invalid; ignored inside a field                                  |
| `qui-number-input` | `disabled`     | `disabled`      | `boolean`           | `false`        | Disables the control                                                   |
| `qui-number-input` | `readOnly`     | `read-only`     | `boolean`           | `false`        | Read-only; ignored inside a field                                      |
| `qui-number-input` | `required`     | `required`      | `boolean`           | `false`        | Required; ignored inside a field                                       |
| `qui-number-input` | `step`         | `step`          | `number \| "any"`   | `1`            | Amount the buttons and arrow keys move by; `any` skips step validation |
| `qui-number-input` | `min`          | `min`           | `number`            | —              | Lower bound for stepping/validation                                    |
| `qui-number-input` | `max`          | `max`           | `number`            | —              | Upper bound for stepping/validation                                    |

## Events

| Tag                | Event         | Detail                                      | Description              |
| ------------------ | ------------- | ------------------------------------------- | ------------------------ |
| `qui-number-input` | `valuechange` | `{ value: string; formattedValue: string }` | Emitted after every edit |

## Methods

| Tag                | Method                   | Returns           | Description                                        |
| ------------------ | ------------------------ | ----------------- | -------------------------------------------------- |
| `qui-number-input` | `focusControl(options?)` | `Promise<void>`   | Focuses the native input                           |
| `qui-number-input` | `getValue()`             | `Promise<string>` | Current plain number, including uncontrolled edits |

## Slots

| Tag                | Slot     | Description                                  |
| ------------------ | -------- | -------------------------------------------- |
| `qui-number-input` | `prefix` | Content rendered at the start of the control |
| `qui-number-input` | `suffix` | Content rendered at the end of the control   |

## CSS parts

| Tag                | Part                | Description      |
| ------------------ | ------------------- | ---------------- |
| `qui-number-input` | `root`              | Field row        |
| `qui-number-input` | `control`           | Control surface  |
| `qui-number-input` | `input`             | Native input     |
| `qui-number-input` | `number-triggers`   | Button group     |
| `qui-number-input` | `increment-trigger` | Increment button |
| `qui-number-input` | `decrement-trigger` | Decrement button |

## CSS custom properties

| Property                          | Default                             | Description            |
| --------------------------------- | ----------------------------------- | ---------------------- |
| `--qui-field-container-color`     | `--md-sys-color-surface-container`  | Control background     |
| `--qui-field-outline-color`       | `--md-sys-color-outline`            | Resting border         |
| `--qui-field-outline-hover-color` | `--md-sys-color-on-surface-variant` | Hover border           |
| `--qui-field-text-color`          | `--md-sys-color-on-surface`         | Value and trigger text |
| `--qui-field-placeholder-color`   | `--md-sys-color-on-surface-variant` | Placeholder text       |
| `--qui-field-focus-ring-color`    | `--md-sys-color-primary`            | Focus ring             |
| `--qui-field-focus-border-color`  | `--md-sys-color-primary`            | Border while focused   |
| `--qui-field-error-color`         | `--md-sys-color-error`              | Invalid border         |

These are shared by the field-surface family (`qui-input`, `qui-number-input`, `qui-date-picker`,
`qui-time-picker`, `qui-otp-input`, `qui-textarea`, `qui-select`, `qui-combobox`) and inherit from the host or any ancestor, so a
`qui-field` or a form section can theme all of its controls:

```css
.checkout {
    --qui-field-container-color: #fff;
    --qui-field-outline-color: #006a6a;
    --qui-field-focus-ring-color: #006a6a;
    --qui-field-text-color: #111;
}
```

## Behavior

- Formatting uses the [Maskito kit number mask](https://maskito.dev/kit/number)
  with locale grouping (`1,234.5` in `en-US`, `1.234,5` in `de-DE`). The locale
  comes from `number-locale`, then the document `lang`, then the browser.
- Set `no-grouping` for a year or a code, so `2027` is not shown as `2,027`.
- The input accepts digits, the locale's decimal separator, and a leading `-`
  unless `min` is zero or more. Set `integer` for whole numbers.
- `min`, `max` and `step` drive the buttons, the arrow keys and constraint validation. Typed
  values outside the range are reported, not changed. See
  [errors](../README.md#errors).
- As in a native number input, screen readers do not see the buttons and use the
  up and down arrow keys.
- `value` in `valuechange`, `getValue()` and the submitted form value are plain
  numbers (`1234.5`), or empty until the number is complete. `formattedValue` is
  the text shown.
- Set `value` to a plain number; it is formatted for display.

## Related

- [`qui-input`](../qui-input/README.md), [`qui-field`](../qui-field/README.md)
