# `qui-date-picker`

Form-associated date input. Type the date with a mask in the locale's order, or
pick it from a calendar. Inside `qui-field`, it inherits the
field's state and label.

## Tags

| Tag               | Summary                    |
| ----------------- | -------------------------- |
| `qui-date-picker` | Form-associated date input |

## Usage

```html
<qui-field id="start">
    <qui-field-label>Start date</qui-field-label>
    <qui-date-picker name="start" min="2026-01-01" max="2026-12-31"></qui-date-picker>
</qui-field>

<qui-date-picker date-locale="en-GB" default-value="2026-12-31"></qui-date-picker>
```

## Properties

| Tag               | Property         | Attribute           | Type                | Default         | Description                                                       |
| ----------------- | ---------------- | ------------------- | ------------------- | --------------- | ----------------------------------------------------------------- |
| `qui-date-picker` | `value`          | `value`             | `string`            | —               | Date as `yyyy-mm-dd`; see [state props](../README.md#state-props) |
| `qui-date-picker` | `defaultValue`   | `default-value`     | `string`            | —               | Initial date for uncontrolled use                                 |
| `qui-date-picker` | `name`           | `name`              | `string`            | —               | Form field name                                                   |
| `qui-date-picker` | `placeholder`    | `placeholder`       | `string`            | date format     | Placeholder text, such as `mm/dd/yyyy`                            |
| `qui-date-picker` | `autocomplete`   | `autocomplete`      | `string`            | —               | Autocomplete hint, such as `bday`                                 |
| `qui-date-picker` | `keyboardHint`   | `keyboard-hint`     | `InputEnterKeyHint` | `""`            | Native `enterkeyhint`                                             |
| `qui-date-picker` | `dateLocale`     | `date-locale`       | `string`            | browser locale  | Locale that sets the order and separator                          |
| `qui-date-picker` | `firstDayOfWeek` | `first-day-of-week` | `number`            | locale's        | First day of the week in the calendar, from `0` (Sunday) to `6`   |
| `qui-date-picker` | `pickerLabel`    | `picker-label`      | `string`            | `"Choose date"` | Accessible name of the calendar and button                        |
| `qui-date-picker` | `invalid`        | `invalid`           | `boolean`           | `false`         | Marks invalid; ignored inside a field                             |
| `qui-date-picker` | `disabled`       | `disabled`          | `boolean`           | `false`         | Disables; ignored inside a field                                  |
| `qui-date-picker` | `readOnly`       | `read-only`         | `boolean`           | `false`         | Read-only; ignored inside a field                                 |
| `qui-date-picker` | `required`       | `required`          | `boolean`           | `false`         | Required; ignored inside a field                                  |
| `qui-date-picker` | `min`            | `min`               | `string`            | —               | Earliest valid date, as `yyyy-mm-dd`                              |
| `qui-date-picker` | `max`            | `max`               | `string`            | —               | Latest valid date, as `yyyy-mm-dd`                                |

## Events

| Tag               | Event         | Detail                                     | Description                      |
| ----------------- | ------------- | ------------------------------------------ | -------------------------------- |
| `qui-date-picker` | `valuechange` | `{ value: string; unmaskedValue: string }` | Emitted after every edit or pick |

## Methods

| Tag               | Method                   | Returns           | Description                                |
| ----------------- | ------------------------ | ----------------- | ------------------------------------------ |
| `qui-date-picker` | `focusControl(options?)` | `Promise<void>`   | Focuses the text input                     |
| `qui-date-picker` | `getValue()`             | `Promise<string>` | Current text, including uncontrolled edits |

## Slots

| Tag               | Slot     | Description                                  |
| ----------------- | -------- | -------------------------------------------- |
| `qui-date-picker` | `prefix` | Content rendered at the start of the control |
| `qui-date-picker` | `suffix` | Content rendered before the calendar button  |

## CSS parts

| Tag               | Part               | Description                                 |
| ----------------- | ------------------ | ------------------------------------------- |
| `qui-date-picker` | `root`             | Field row                                   |
| `qui-date-picker` | `control`          | Control surface                             |
| `qui-date-picker` | `input`            | Text input                                  |
| `qui-date-picker` | `picker-trigger`   | Calendar button                             |
| `qui-date-picker` | `calendar`         | Calendar inside the popover                 |
| `qui-date-picker` | `view-trigger`     | Title that switches between days and months |
| `qui-date-picker` | `previous-trigger` | Previous month or year                      |
| `qui-date-picker` | `next-trigger`     | Next month or year                          |
| `qui-date-picker` | `day`              | Day button                                  |
| `qui-date-picker` | `month`            | Month button                                |
| `qui-date-picker` | `today-trigger`    | Picks today                                 |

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
`qui-otp-input`, `qui-textarea`, `qui-select`, `qui-combobox`) and inherit from the host or any ancestor, so a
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

- The mask is the [Maskito kit date mask](https://maskito.dev/kit/date). The
  locale comes from `date-locale`, then the document `lang`, then the browser.
- `unmaskedValue` and the submitted form value are `yyyy-mm-dd`, or empty until
  the date is complete. `getValue()` and `valuechange`'s `value` are the text.
- Pasted and autofilled `yyyy-mm-dd` dates are converted to the shown format.
- The up and down arrow keys change the part under the caret.
- Dates that do not exist, such as 31 February, and dates outside `min` and
  `max` are reported, not changed. The browser words
  the message, unless you [register your own](../../../README.md#languages).
- Month and day names, "Today" and the first day of the week come from the
  browser's `Intl` data for the same locale as the mask. `first-day-of-week`
  overrides only the week. The calendar is
  Gregorian. It needs
  [`Intl.Locale.getWeekInfo()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Locale/getWeekInfo).
- The calendar opens on the typed date, or today, with days outside `min` and
  `max` disabled. Days of the neighboring months complete the weeks and are
  disabled too. The title switches to the months of the year.
- Picking a day writes it, closes the calendar and returns focus to its button.
  Escape closes it without a change; a dialog around it stays open.

### Calendar keys

These follow the [W3C date picker pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).

| Key                                | Days                      | Months                      |
| ---------------------------------- | ------------------------- | --------------------------- |
| Arrow keys                         | Previous or next day/week | Previous or next month/row  |
| Home, End                          | First or last day of week | First or last month of year |
| Page Up, Page Down                 | Previous or next month    | Previous or next year       |
| Shift + Page Up, Shift + Page Down | Previous or next year     | Previous or next year       |
| Enter, Space                       | Picks the day             | Shows the month             |

## Related

- [`qui-popover`](../qui-popover/README.md), [`qui-input`](../qui-input/README.md), [`qui-number-input`](../qui-number-input/README.md),
  [`qui-field`](../qui-field/README.md)
