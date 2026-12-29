# `qui-otp-input`

Form-associated input for a one-time code, with a cell for each character.
Inside `qui-field`, it inherits the field's state and label.

## Tags

| Tag             | Summary                             |
| --------------- | ----------------------------------- |
| `qui-otp-input` | Form-associated one-time code input |

## Usage

```html
<qui-field id="code">
    <qui-field-label>Verification code</qui-field-label>
    <qui-otp-input name="code"></qui-otp-input>
    <qui-field-helper-text>Enter the 6 digits we sent to your phone.</qui-field-helper-text>
</qui-field>

<qui-otp-input code-length="8" alphanumeric text-case="uppercase"></qui-otp-input>
```

To submit as soon as the code is complete:

```ts
otp.addEventListener("valuechange", (event) => {
    if (event.detail.value.length === otp.codeLength) {
        form.requestSubmit();
    }
});
```

## Properties

| Tag             | Property       | Attribute       | Type                                   | Default           | Description                                               |
| --------------- | -------------- | --------------- | -------------------------------------- | ----------------- | --------------------------------------------------------- |
| `qui-otp-input` | `codeLength`   | `code-length`   | `number`                               | `6`               | Number of characters                                      |
| `qui-otp-input` | `alphanumeric` | `alphanumeric`  | `boolean`                              | `false`           | Allow the letters A to Z as well as digits                |
| `qui-otp-input` | `textCase`     | `text-case`     | `"none" \| "uppercase" \| "lowercase"` | `"none"`          | Normalizes the case of letters                            |
| `qui-otp-input` | `value`        | `value`         | `string \| number`                     | —                 | Code to show; see [state props](../README.md#state-props) |
| `qui-otp-input` | `defaultValue` | `default-value` | `string \| number`                     | —                 | Initial value for uncontrolled use                        |
| `qui-otp-input` | `name`         | `name`          | `string`                               | —                 | Form field name                                           |
| `qui-otp-input` | `placeholder`  | `placeholder`   | `string`                               | —                 | Placeholder, one character for each cell                  |
| `qui-otp-input` | `autocomplete` | `autocomplete`  | `string`                               | `"one-time-code"` | Autocomplete hint                                         |
| `qui-otp-input` | `keyboardHint` | `keyboard-hint` | `InputEnterKeyHint`                    | `""`              | Native `enterkeyhint`                                     |
| `qui-otp-input` | `invalid`      | `invalid`       | `boolean`                              | `false`           | Marks invalid; ignored inside a field                     |
| `qui-otp-input` | `disabled`     | `disabled`      | `boolean`                              | `false`           | Disables; ignored inside a field                          |
| `qui-otp-input` | `readOnly`     | `read-only`     | `boolean`                              | `false`           | Read-only; ignored inside a field                         |
| `qui-otp-input` | `required`     | `required`      | `boolean`                              | `false`           | Required; ignored inside a field                          |

## Events

| Tag             | Event         | Detail                                     | Description                                        |
| --------------- | ------------- | ------------------------------------------ | -------------------------------------------------- |
| `qui-otp-input` | `valuechange` | `{ value: string; unmaskedValue: string }` | Emitted after every edit. Both values are the code |

## Methods

| Tag             | Method                   | Returns           | Description                                |
| --------------- | ------------------------ | ----------------- | ------------------------------------------ |
| `qui-otp-input` | `focusControl(options?)` | `Promise<void>`   | Focuses the native input                   |
| `qui-otp-input` | `getValue()`             | `Promise<string>` | Current code, including uncontrolled edits |

## Slots

None.

## CSS parts

| Tag             | Part      | Description                            |
| --------------- | --------- | -------------------------------------- |
| `qui-otp-input` | `root`    | Full-width row, which limits the cells |
| `qui-otp-input` | `control` | Control surface around the cells       |
| `qui-otp-input` | `input`   | Native input, which draws the dividers |

## CSS custom properties

| Property                          | Default                             | Description          |
| --------------------------------- | ----------------------------------- | -------------------- |
| `--qui-field-container-color`     | `--md-sys-color-surface-container`  | Control background   |
| `--qui-field-outline-color`       | `--md-sys-color-outline`            | Resting border       |
| `--qui-field-outline-hover-color` | `--md-sys-color-on-surface-variant` | Hover border         |
| `--qui-field-text-color`          | `--md-sys-color-on-surface`         | Code characters      |
| `--qui-field-placeholder-color`   | `--md-sys-color-on-surface-variant` | Placeholder text     |
| `--qui-field-focus-ring-color`    | `--md-sys-color-primary`            | Focus ring           |
| `--qui-field-focus-border-color`  | `--md-sys-color-primary`            | Border while focused |
| `--qui-field-error-color`         | `--md-sys-color-error`              | Invalid border       |
| `--qui-otp-input-cell-width`      | `2.75rem`                           | Widest a cell can be |

## Behavior

- It is one native input with `autocomplete="one-time-code"`, so
  [codes from messages](https://web.dev/articles/sms-otp-form), paste, undo and
  text selection work as in any text field.
- Characters that do not fit are dropped, so pasting `Code: 012-345` gives
  `012345`.
- Typing over a character replaces it. The rest stay in place.
- An incomplete code is invalid. An empty one is invalid only with `required`.
- Cells narrow together when the row does not fit.
- Codes read left to right, also on right-to-left pages.
- Cells line up because the font is monospaced. Keep it so if you change the font
  through `::part(input)`.

## Related

- [`qui-input`](../qui-input/README.md), [`qui-field`](../qui-field/README.md)
