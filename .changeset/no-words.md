---
"@quanttrinh/qui": minor
---

qui no longer has words of its own, so apps have nothing to translate:

- Form controls have the native `validity` and `validationMessage`, so an `invalid` listener can show its own errors.
- `invalid` only shows an error. It no longer blocks the form or replaces the reason in `validity`.
- `qui-input`: the button that shows a password is gone. Put your own in the `suffix` slot.
- `qui-select` and `qui-combobox`: no default placeholder, empty or loading text. A list with nothing to show stays hidden.
- `qui-date-picker`: `picker-label` is gone. The field's label names the button and the calendar.
- `qui-number-input`: the up and down arrow keys step the number, and screen readers get a native-like spin button.
