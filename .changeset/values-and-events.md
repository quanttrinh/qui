---
"@quanttrinh/qui": minor
---

Controls work like native ones in forms, and events only reach the component that sent them:

- `qui-number-input` and `qui-date-picker`: `value` in `valuechange` and `getValue()` are what the form submits, such as `1234.5` or `2026-03-04`, so they can go back into `value`. The text shown is `formattedValue`, which replaces `unmaskedValue`.
- `qui-otp-input`: `valuechange` only has `value`.
- Enter in a control submits the form, through its first submit button.
- `qui-button` is a form control: a disabled `<fieldset>` disables it, `click()` on the element submits, and `preventDefault()` on a click stops the submit.
- Setting `disabled` to `false` enables a control that has a `disabled` attribute.
- `openchange`, `dismiss` and `dialogcancel` no longer bubble.
- `qui-tabs` emits `tabchange` and `qui-accordion` emits `accordionchange` instead of `valuechange`. Neither bubbles.
- `qui-select` and `qui-combobox`: `overscan` and `estimate-size` are gone.
