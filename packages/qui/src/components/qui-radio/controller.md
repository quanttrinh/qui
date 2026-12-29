# RadioGroupController

Selection and keyboard navigation for `qui-radio-group`. The controller is also
the value of `radioGroupContext`, so radios call it directly.

## Role

Component controller. Extends `ControlledControllerBase<string | undefined>`.

## API

| Member                        | Description                                               |
| ----------------------------- | --------------------------------------------------------- |
| `form`                        | Effective disabled, read-only, and invalid state          |
| `inputs`                      | `RovingFocusRegistry` of native inputs                    |
| `isSelected(value)`           | Whether a radio is selected                               |
| `select(value)`               | Commits unless disabled, read-only, or unchanged          |
| `tabStop()`                   | The selected enabled radio, or else the first enabled one |
| `handleKeyDown(event, value)` | Moves focus and selection, wrapping at the ends           |

## Notes

- Browsers group radios within one shadow root only, so the group provides the
  arrow keys and the single tab stop itself.
- `tabStop()` is also the target of field labels, `focusControl()`, and
  validation. Radios register again when their disabled state changes, which
  re-anchors validation.
- The group root renders form ARIA only, so changes notify subscribers instead
  of rendering the root.
