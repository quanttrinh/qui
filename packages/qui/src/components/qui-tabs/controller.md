# TabsController

Selection, part registration, and keyboard navigation for `qui-tabs`. The
controller is also the value of `tabsContext`, so parts call it directly.

## Role

Component controller. Extends `ControlledControllerBase<string | undefined>` and
reads its configuration from the `qui-tabs` props (`TabsHost`).

## API

| Member                        | Description                                      |
| ----------------------------- | ------------------------------------------------ |
| `props`                       | The `qui-tabs` props parts style themselves from |
| `triggers`                    | `RovingFocusRegistry` of tab buttons             |
| `panels`                      | `KeyedHostRegistry` of panel hosts               |
| `isSelected(value)`           | Whether a tab is selected                        |
| `select(value)`               | Selects a tab, or clears it when `deselectable`  |
| `handleKeyDown(event, value)` | Moves focus; also selects in automatic mode      |

## Notes

- Value and registration changes notify context subscribers. Parts select the
  values they render, so unaffected parts skip the re-render.
- Parts register after each render through `ContextPartController.register`.
