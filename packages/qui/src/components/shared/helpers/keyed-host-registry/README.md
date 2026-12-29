# KeyedHostRegistry

Registry of mounted parts by key, kept in registration order.

## API

| Member                             | Description                                     |
| ---------------------------------- | ----------------------------------------------- |
| `new KeyedHostRegistry(onChange?)` | `onChange` runs once after a batch of changes   |
| `register(key, entry)`             | Stores an entry; returns an unregister function |
| `get(key)`                         | Entry for a key                                 |
| `values()`                         | Entries in registration order                   |

## Notes

- An unregister function removes only its own entry, so a stale call cannot drop
  a replacement.
- Extended by `RovingFocusRegistry`.
