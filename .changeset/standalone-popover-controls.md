---
"@quanttrinh/qui": patch
---

Share `PopoverController` across `qui-popover`, `qui-select`, `qui-combobox`, `qui-date-picker`, and `qui-time-picker` instead of nesting `<qui-popover>` inside their shadow DOM, fixing standalone imports that did not also register `qui-popover`.
