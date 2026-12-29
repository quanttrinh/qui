---
"@quanttrinh/qui": patch
---

Fix state, keyboard, layout and type problems.

**State and forms**

- `qui-radio-group`, `qui-switch` and `qui-checkbox` ignored clicks after a form reset or restore.
- A radio in a controlled group looked checked after a click that did not change the value.
- A disabled `<fieldset>` did not disable the native control inside a `qui-field`.

**Keyboard**

- Arrow, Home and End keys did not move between radios, a radio group had several tab stops, and tabs could not be reached with Tab when none was selected.
- Escape in a popover also closed the dialog around it.

**Dialogs, popovers and lists**

- A modal dialog lost its modality when moved in the document while open, and cancelling a file picker inside it emitted `dialogcancel`.
- Popovers and option lists ran past the window edge when neither side had room.
- `qui-combobox` with an initial selection listed only the options that match its label.
- `qui-select` kept its list's scroll position when its trigger closed it.

**Layout and styling**

- `orientation="horizontal"` had no effect on `qui-radio-group`.
- The page below `qui-tabs` moved when the open panel first appeared.
- Focus rings rendered at 0.5px instead of 2px, and invalid checkboxes, radios and switches lost their error border when checked.
- Components ignored the page font, and disabled ones did not show the not-allowed cursor everywhere.
- `prefix` and `suffix` content had no padding in server-rendered inputs.

**Types**

- The types of the `qui-field-*` parts imported a file that is not in the package.
