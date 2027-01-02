# `PopoverController`

Manages a controlled `popover="manual"` panel: top-layer `showPopover` /
`hidePopover`, CSS anchor positioning with Floating UI fallback (`followAnchor`),
`[autofocus]` restoration, and outside-click / Escape dismissal.

Used by `qui-popover`, `PickerInputMixin` (`qui-date-picker`, `qui-time-picker`),
and `OptionListController` (`qui-select`, `qui-combobox`) so none of them nest a
`<qui-popover>` element inside their shadow DOM and standalone imports stay
self-contained.

Import it directly from `./popover-controller`, not from `shared/controllers`,
so components without popovers pay zero extra bytes.
