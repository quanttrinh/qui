---
"@quanttrinh/qui": minor
---

Add new components, options and entry points.

**New components**

- `qui-date-picker`: a date input to type in the locale's order or pick from a calendar, with `min`, `max` and `first-day-of-week`. Values are `yyyy-mm-dd`.
- `qui-otp-input`: a one-time code input with a cell for each character. It is one native input, so message autofill, paste and screen readers work.
- `qui-menu` and `qui-menu-item`: a menu of actions that opens from a button.
- `qui-nav`, `qui-nav-group` and `qui-nav-item`: links between pages, in a column or a row. Groups open in place or in a floating panel, and can hold any element.

**Existing components**

- `qui-accordion` has `heading-level`, so its triggers fit the page's outline. The default is still 3.
- `qui-button` has a `destructive` variant, and `haspopup` and `expanded` for a button that opens something.
- `qui-select` and `qui-combobox` send `optionrows` with the visible options, so any framework can render their content into slots.
- `value` and `default-value` on `qui-select`, `qui-combobox` and `qui-accordion` also take one value, so they work in HTML.
- `qui-popover` focuses slotted `autofocus` content when it opens.
- Tabs that do not fit scroll.

**Styling**

- `qui-input` has the parts `prefix`, `suffix` and `visibility-trigger`, and `qui-card` has `title`, `description`, `content` and `actions`.
- `--qui-radio-dot-color`, `--qui-popover-text-color` and `--global-font-body` set the radio dot, popover text and page font.
- Transitions are instant under reduced motion.

**Packages**

- `@quanttrinh/qui/loader` loads each component when it first appears, for bundlers.
- `ContextPartController`, `createContext()`, `provideContext()`, `consumeOnce()` and their types are exported for your own components. They use the `context-request` protocol through `@lit/context`.

**Performance**

- `qui-select` and `qui-combobox` render option rows only while open, so closed ones mount in about half the script time.
