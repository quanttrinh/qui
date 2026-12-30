---
"@quanttrinh/qui": minor
---

Use slots for visible text, and one name for screen reader labels:

- `qui-checkbox`, `qui-switch` and `qui-radio`: put the text inside the element instead of in `label`.
- `qui-nav-group`: use the `label` slot instead of the `label` attribute.
- `qui-select`: use the `placeholder` and `empty` slots instead of `placeholder` and `empty-text`.
- `qui-combobox`: use the `empty` and `loading` slots instead of `empty-text` and `loading-text`.
- `label` on `qui-button`, `qui-icon` and `qui-nav`, and `dialog-label` on `qui-dialog`, are now `accessible-label`.
