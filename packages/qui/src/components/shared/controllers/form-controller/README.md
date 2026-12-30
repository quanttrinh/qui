# FormController

Form-associated integration shared by every editable control: form value,
validity, reset/restore, field association, and disabled propagation.

## Role

Reactive controller. Extends `ReactiveControllerBase`.

## State

```ts
interface FormState {
    multiple?: boolean;
    values: readonly string[];
    validationElement?: HTMLElement;
}
```

The host is the component instance, typed as `FormControlHost`. The controller
reads `internals`, `name`, `disabled`, `readOnly`, `required`, and `invalid`
from it directly, so components do not forward those props.

`state()` is the single source of truth for the submitted value and validation
anchor. An empty values array submits nothing; otherwise a single-value control
submits `values[0]` and a multi-value control submits `FormData`. An empty
string value still submits an empty entry.

## Options

| Option                  | Type                                       | Description                                   |
| ----------------------- | ------------------------------------------ | --------------------------------------------- |
| `control`               | `FieldControlHandle` (optional)            | Focus/click handle that field labels target   |
| `state`                 | `() => FormState`                          | Current value and validation anchor           |
| `validity`              | `(state, form) => FormValidity` (optional) | Custom validity; defaults to required/invalid |
| `native`                | `"radio" \| "select"` (optional)           | Native control that words a missing selection |
| `onReset` / `onRestore` | callbacks                                  | Component-owned state updates                 |
| `onChange`              | `() => void` (optional)                    | Field or form-disabled state changed          |

## API

| Member                                                   | Description                                                       |
| -------------------------------------------------------- | ----------------------------------------------------------------- |
| `fieldApi`                                               | Nearest `FieldApi`, or `undefined`                                |
| `isDisabled` / `isReadOnly` / `isRequired` / `isInvalid` | Field value when present, otherwise host prop                     |
| `controlProps`                                           | `disabled`, `required`, and `aria-invalid` for the native control |
| `setDisabled(disabled)`                                  | Form-disabled path: notify, request render, sync                  |
| `reset()`                                                | Runs `onReset`, then syncs                                        |
| `restore(state)`                                         | Restores the submitted value, runs `onRestore`, syncs             |
| `sync()`                                                 | Writes form value when raw inputs change, plus validity           |

## Lifecycle

- Field discovery, late providers, and teardown come from an internal
  `ContextPartController` for `fieldContext`; attaching registers the control.
- `hostDidRender` — re-syncs the current form value and validity.
- `hostDisconnected` — unsubscribes and unregisters the control.

## Notes

- Messages come from the browser, unless the app registered one for the page's
  language with `registerMessages()`. A control marked `invalid` uses its
  field's error text, or the registered `invalid` text without one.
- Field state wins over the control's own props, so a disabled field disables
  all controls.
- `sync()` uses `shallowEqual` on the raw value inputs (disabled, name,
  multiple, values) to skip `setFormValue()` when nothing changed. Validity is
  always written because `setValidity()` is cheap and idempotent, which keeps
  late validation anchors correct.
- Restore state is a JSON-encoded values array. This keeps "no values" and
  "one empty value" distinct, which matters for unchecked checkboxes and empty
  single selects.
- Disabled controls submit `null` and report no validity. `sync()` is a no-op
  during SSR.
- `FormControlMixin` forwards `formResetCallback`, `formDisabledCallback`, and
  `formStateRestoreCallback` to `reset()`, `setDisabled()`, and `restore()`.
