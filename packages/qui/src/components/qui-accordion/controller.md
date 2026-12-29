# AccordionController

Expanded state, part registration, and keyboard navigation for `qui-accordion`.
The controller is also the value of `accordionContext`; each item adds
`accordionItemContext` with its resolved value and state.

## Role

Component controller. Extends `ControlledControllerBase<string[]>` and reads its
configuration from the `qui-accordion` props (`AccordionHost`).

## API

| Member                        | Description                              |
| ----------------------------- | ---------------------------------------- |
| `triggers`                    | `RovingFocusRegistry` of trigger buttons |
| `contents`                    | `KeyedHostRegistry` of content hosts     |
| `isExpanded(value)`           | Whether an item is expanded              |
| `toggle(value)`               | Expands or collapses an item             |
| `handleKeyDown(event, value)` | Moves focus between triggers             |

## Notes

- An open item closes only when `multiple` or `collapsible` allows it. Single
  mode replaces the array; multiple mode adds and removes.
- The root template is static, so changes notify subscribers instead of
  rendering the root.
