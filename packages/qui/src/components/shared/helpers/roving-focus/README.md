# Roving focus

Helpers for widgets with a single tab stop and arrow-key navigation.

## API

| Member                                               | Description                                            |
| ---------------------------------------------------- | ------------------------------------------------------ |
| `moveIndex(length, current, { delta, loop })`        | The next index, or `undefined` when blocked at an edge |
| `arrowDelta(key, orientation?, rtl?)`                | Direction of an arrow key, mirrored in RTL             |
| `RovingFocusRegistry.add(value, host, control)`      | Registers a control; returns an unregister function    |
| `RovingFocusRegistry.enabled()`                      | Enabled entries in document order                      |
| `RovingFocusRegistry.tabStop(selected)`              | The selected entry, or else the first enabled one      |
| `RovingFocusRegistry.fromKey(event, value, options)` | The entry an Arrow, Home, or End key moves to          |

## Notes

- Text direction comes from the native `dir` attribute through `:dir(rtl)`.
- `fromKey` prevents the default action of every navigation key it handles, and
  leaves Alt, Ctrl, and Meta combinations to the browser.
- Entries are sorted with `compareDocumentPosition` because registration order
  does not always match document order.
- `RovingFocusRegistry` extends `KeyedHostRegistry`.
