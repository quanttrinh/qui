# `qui-time-picker`

Form-associated time input. Type the time with a mask in the locale's format, or
pick it from columns of hours and minutes. Inside `qui-field`, it inherits the
field's state and label.

## Tags

| Tag               | Summary                    |
| ----------------- | -------------------------- |
| `qui-time-picker` | Form-associated time input |

## Usage

```html
<qui-field id="start">
    <qui-field-label>Start time</qui-field-label>
    <qui-time-picker name="start" min="08:00" max="22:00"></qui-time-picker>
</qui-field>

<qui-time-picker time-locale="en-GB" default-value="14:30" minute-step="15"></qui-time-picker>
```

## Properties

| Tag               | Property       | Attribute       | Type                | Default        | Description                                                  |
| ----------------- | -------------- | --------------- | ------------------- | -------------- | ------------------------------------------------------------ |
| `qui-time-picker` | `value`        | `value`         | `string`            | —              | Time as `HH:mm`; see [state props](../README.md#state-props) |
| `qui-time-picker` | `defaultValue` | `default-value` | `string`            | —              | Initial time for uncontrolled use                            |
| `qui-time-picker` | `name`         | `name`          | `string`            | —              | Form field name                                              |
| `qui-time-picker` | `placeholder`  | `placeholder`   | `string`            | time format    | Placeholder text, such as `hh:mm`                            |
| `qui-time-picker` | `autocomplete` | `autocomplete`  | `string`            | —              | Autocomplete hint                                            |
| `qui-time-picker` | `keyboardHint` | `keyboard-hint` | `InputEnterKeyHint` | `""`           | Native `enterkeyhint`                                        |
| `qui-time-picker` | `timeLocale`   | `time-locale`   | `string`            | browser locale | Locale that sets a 12-hour or 24-hour clock                  |
| `qui-time-picker` | `minuteStep`   | `minute-step`   | `number`            | `5`            | Minutes between the choices in the popup                     |
| `qui-time-picker` | `invalid`      | `invalid`       | `boolean`           | `false`        | Marks invalid; ignored inside a field                        |
| `qui-time-picker` | `disabled`     | `disabled`      | `boolean`           | `false`        | Disables the control                                         |
| `qui-time-picker` | `readOnly`     | `read-only`     | `boolean`           | `false`        | Read-only; ignored inside a field                            |
| `qui-time-picker` | `required`     | `required`      | `boolean`           | `false`        | Required; ignored inside a field                             |
| `qui-time-picker` | `min`          | `min`           | `string`            | —              | Earliest valid time, as `HH:mm`                              |
| `qui-time-picker` | `max`          | `max`           | `string`            | —              | Latest valid time, as `HH:mm`                                |

## Events

| Tag               | Event         | Detail                                      | Description                      |
| ----------------- | ------------- | ------------------------------------------- | -------------------------------- |
| `qui-time-picker` | `valuechange` | `{ value: string; formattedValue: string }` | Emitted after every edit or pick |

## Methods

| Tag               | Method                   | Returns           | Description                                |
| ----------------- | ------------------------ | ----------------- | ------------------------------------------ |
| `qui-time-picker` | `focusControl(options?)` | `Promise<void>`   | Focuses the text input                     |
| `qui-time-picker` | `getValue()`             | `Promise<string>` | Current time, including uncontrolled edits |

## Slots

| Tag               | Slot     | Description                                  |
| ----------------- | -------- | -------------------------------------------- |
| `qui-time-picker` | `prefix` | Content rendered at the start of the control |
| `qui-time-picker` | `suffix` | Content rendered before the clock button     |

## CSS parts

| Tag               | Part             | Description                                |
| ----------------- | ---------------- | ------------------------------------------ |
| `qui-time-picker` | `root`           | Field row                                  |
| `qui-time-picker` | `control`        | Control surface                            |
| `qui-time-picker` | `input`          | Text input                                 |
| `qui-time-picker` | `picker-trigger` | Clock button                               |
| `qui-time-picker` | `times`          | Columns inside the popover                 |
| `qui-time-picker` | `hour`           | Hour button                                |
| `qui-time-picker` | `minute`         | Minute button                              |
| `qui-time-picker` | `day-period`     | AM or PM button                            |
| `qui-time-picker` | `scroll-button`  | Arrow above or below a column that scrolls |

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

- The mask is the [Maskito kit time mask](https://maskito.dev/kit/time). The
  locale comes from `time-locale`, then the document `lang`, then the browser.
  To choose the clock yourself, add it to the locale: `en-US-u-hc-h23` is
  English with 24 hours.
- `value` in `valuechange`, `getValue()` and the submitted form value are
  `HH:mm`, or empty until the time is complete. `formattedValue` is the text
  shown.
- Supplied and pasted `HH:mm` times are converted to the shown format. Seconds
  are dropped.
- The up and down arrow keys change the part under the caret.
- Times outside `min` and `max`, and times without AM or PM on a 12-hour clock,
  are reported, not changed. See
  [errors](../README.md#errors). As in a native time input, a `max` before `min` crosses midnight.
- The field's label also names the button and the popup. Without a field, they
  use the browser's word for an hour.
- The popup opens on the typed time, or the current hour, with times outside
  `min` and `max` disabled. The names of the columns come from the browser's
  `Intl` data.
- A small arrow above or below a column shows that there is more, and scrolls to
  it. Browsers without scroll-driven animations (before Chrome 115, Safari 26 and
  Firefox 159) do not show the arrows.
- Picking writes the time straight away and keeps the popup open, so the other
  columns can follow. In an empty input, an hour picks the full hour.
- `minute-step` limits only the choices in the popup. Any minute can be typed.
- Escape closes the popup and returns focus to its button; a dialog around it
  stays open. What was picked stays.

### Popup keys

| Key          | Action                            |
| ------------ | --------------------------------- |
| Up, Down     | Previous or next value            |
| Home, End    | First or last value of the column |
| Left, Right  | Column to the left or right       |
| Enter, Space | Picks the value                   |

## Related

- [`qui-date-picker`](../qui-date-picker/README.md), [`qui-popover`](../qui-popover/README.md), [`qui-input`](../qui-input/README.md),
  [`qui-field`](../qui-field/README.md)
