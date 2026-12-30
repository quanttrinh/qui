# `qui-input`

Single-line, form-associated input with text/tel/search/password/url types,
masks, text casing, and prefix/suffix slots. For numbers,
use [`qui-number-input`](../qui-number-input/README.md). Inside `qui-field`, it inherits the field's state and label.

## Tags

| Tag         | Summary                           |
| ----------- | --------------------------------- |
| `qui-input` | Form-associated single-line input |

## Usage

```html
<qui-field id="email" required>
    <qui-field-label>Email</qui-field-label>
    <qui-input autocomplete="email" placeholder="you@example.com"></qui-input>
    <qui-field-helper-text>We never share it.</qui-field-helper-text>
</qui-field>

<qui-input input-type="password" value="secret"></qui-input>

<qui-input placeholder="Amount">
    <span slot="prefix">$</span>
    <span slot="suffix">USD</span>
</qui-input>
```

To let people see a password, put a button in the `suffix` slot and switch `input-type` between
`password` and `text`. The text stays. The `-webkit-text-security` property cannot do this: browsers
ignore `none` on a password, and `disc` on plain text still lets screen readers read it.

```tsx
<qui-input inputType={visible ? "text" : "password"}>
    <qui-button
        slot="suffix"
        variant="text"
        size="sm"
        iconOnly
        accessibleLabel={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible(!visible)}
    >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
    </qui-button>
</qui-input>
```

## Properties

| Tag         | Property             | Attribute             | Type                  | Default  | Description                                                   |
| ----------- | -------------------- | --------------------- | --------------------- | -------- | ------------------------------------------------------------- |
| `qui-input` | `inputType`          | `input-type`          | `InputType`           | `"text"` | `text`, `tel`, `search`, `password`, or `url`                 |
| `qui-input` | `mask`               | `mask`                | `InputMaskPattern`    | —        | Mask tokens, or a Maskito mask from JavaScript (see Behavior) |
| `qui-input` | `textCase`           | `text-case`           | `InputTextCase`       | `"none"` | `none`, `uppercase`, or `lowercase`                           |
| `qui-input` | `autocapitalizeHint` | `autocapitalize-hint` | `InputAutocapitalize` | derived  | Native `autocapitalize` hint                                  |
| `qui-input` | `value`              | `value`               | `string \| number`    | —        | Text to show; see [state props](../README.md#state-props)     |
| `qui-input` | `defaultValue`       | `default-value`       | `string \| number`    | —        | Initial value for uncontrolled use                            |
| `qui-input` | `name`               | `name`                | `string`              | —        | Form field name                                               |
| `qui-input` | `placeholder`        | `placeholder`         | `string`              | —        | Placeholder text                                              |
| `qui-input` | `autocomplete`       | `autocomplete`        | `string`              | —        | Autocomplete hint                                             |
| `qui-input` | `keyboardHint`       | `keyboard-hint`       | `InputEnterKeyHint`   | `""`     | Native `enterkeyhint`                                         |
| `qui-input` | `noSpellcheck`       | `no-spellcheck`       | `boolean`             | `false`  | Turn off the browser's spellcheck                             |
| `qui-input` | `inputModeHint`      | `input-mode-hint`     | `InputMode`           | —        | Native `inputmode`; does not restrict the text                |
| `qui-input` | `maxLength`          | `max-length`          | `number`              | —        | Maximum characters                                            |
| `qui-input` | `minLength`          | `min-length`          | `number`              | —        | Minimum characters                                            |
| `qui-input` | `inputPattern`       | `input-pattern`       | `string`              | —        | Native validation pattern                                     |
| `qui-input` | `invalid`            | `invalid`             | `boolean`             | `false`  | Marks invalid; ignored inside a field                         |
| `qui-input` | `disabled`           | `disabled`            | `boolean`             | `false`  | Disables the control                                          |
| `qui-input` | `readOnly`           | `read-only`           | `boolean`             | `false`  | Read-only; ignored inside a field                             |
| `qui-input` | `required`           | `required`            | `boolean`             | `false`  | Required; ignored inside a field                              |

## Events

| Tag         | Event         | Detail                                     | Description                                                                                                |
| ----------- | ------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `qui-input` | `valuechange` | `{ value: string; unmaskedValue: string }` | Emitted after every edit. `value` is the text shown, and `unmaskedValue` leaves out the literals of a mask |

## Methods

| Tag         | Method                   | Returns           | Description                                        |
| ----------- | ------------------------ | ----------------- | -------------------------------------------------- |
| `qui-input` | `focusControl(options?)` | `Promise<void>`   | Focuses the native input                           |
| `qui-input` | `getValue()`             | `Promise<string>` | Current native value, including uncontrolled edits |

## Slots

| Tag         | Slot     | Description                                  |
| ----------- | -------- | -------------------------------------------- |
| `qui-input` | `prefix` | Content rendered at the start of the control |
| `qui-input` | `suffix` | Content rendered at the end of the control   |

## CSS parts

| Tag         | Part      | Description     |
| ----------- | --------- | --------------- |
| `qui-input` | `root`    | Field row       |
| `qui-input` | `control` | Control surface |
| `qui-input` | `input`   | Native input    |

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

### Masks

Use `mask` for fixed formats; literals are inserted automatically.

```html
<qui-input mask="(###) ###-####"></qui-input>
<qui-input mask="AA-####"></qui-input>
<qui-input mask="##/##/####"></qui-input>
```

| Token     | Matches                              |
| --------- | ------------------------------------ |
| `#`       | digit                                |
| `A`       | letter                               |
| `W`       | word character                       |
| `?`       | any character                        |
| `[ ... ]` | character class                      |
| `{n}`     | repeat the previous token            |
| `\`       | display the next character literally |

Backslash always means literal, even for tokens (`\A-####` → `A-1234`).
Variable-width repeats (`*`, `+`, `{n,}`, `{n,m}`) are not supported. For
those, set `mask` from JavaScript to a [Maskito mask](https://maskito.dev/core-concepts/mask-expression).

### Text case

`text-case` normalizes the value itself (not just appearance) before masking:

```html
<qui-input text-case="uppercase"></qui-input>
<qui-input text-case="lowercase" mask="AA-####"></qui-input>
```

`ab1234` becomes `AB-1234` with the masked example; the display value, unmasked
value, and form submission all use the normalized case. `autocapitalize` is derived from `text-case`
(`characters`/`none`); override it with `autocapitalize-hint`. For display-only
casing, use CSS instead: `qui-input::part(input) { text-transform: uppercase; }`.

### Native hints

- `keyboard-hint` forwards `enterkeyhint` for every input type.
- `input-mode-hint` only chooses the virtual keyboard. To accept only digits, use a
  `mask`, or [`qui-number-input`](../qui-number-input/README.md) for a number.

## Related

- [`qui-number-input`](../qui-number-input/README.md),
  [`qui-field`](../qui-field/README.md), [`qui-textarea`](../qui-textarea/README.md)
