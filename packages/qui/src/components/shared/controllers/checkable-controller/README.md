# CheckableController

Checked state and native-input synchronization shared by checkbox-like controls.

## Role

Reactive controller. Extends `ControlledControllerBase<boolean>`.

## Options

| Option              | Type                         | Description                         |
| ------------------- | ---------------------------- | ----------------------------------- |
| `getChecked`        | `() => boolean \| undefined` | Controlled value                    |
| `getDefaultChecked` | `() => boolean`              | Initial value for uncontrolled mode |
| `getIndeterminate`  | `() => boolean` (optional)   | Prop-level indeterminate override   |
| `isDisabled`        | `() => boolean`              | Blocks interaction                  |
| `isReadOnly`        | `() => boolean`              | Blocks commits                      |
| `onChange`          | `(checked: boolean) => void` | Called with the committed state     |

## API

| Member                          | Description                                           |
| ------------------------------- | ----------------------------------------------------- |
| `state`                         | `"checked"`, `"unchecked"`, or `"indeterminate"`      |
| `isChecked` / `isIndeterminate` | Boolean views of `state`                              |
| `initialChecked`                | Initial state used by form reset                      |
| `setInput(input)`               | Tracks the native input and syncs its state           |
| `toggle()`                      | Flips state; indeterminate becomes checked            |
| `setChecked(value)`             | Commits unless disabled/read-only; otherwise re-syncs |
| `syncInput()`                   | Pushes state into the native input                    |
| `handleChange`                  | JSX handler for the native input                      |

## Lifecycle

- `hostDidRender` — syncs `input.checked` and `input.indeterminate`.

## Notes

- Disabled and read-only controls never commit from native input events; the
  native state is re-synced instead.
