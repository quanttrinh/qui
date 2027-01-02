# `OverflowController`

Moves trailing light-DOM children between a default inline `<slot />` and a named
`<slot name="overflow" />` when space runs out, supporting both `horizontal` and
`vertical` orientations and both `partial` and `all` (hamburger) collapse modes.

Import it directly from `./overflow-controller`, not from `shared/controllers`,
so unrelated components pay zero extra bytes.

## Behavior

- Observes its container with `ResizeObserver`, its host with `MutationObserver`
  (excluding the `slot` attribute so its own assignments never loop), and
  `document.fonts.ready` to invalidate cached sizes.
- Runs a two-pass cutoff via `computeOverflowPlan()`: first checks if all items
  fit without reserving trigger space; if not, either moves everything to
  `overflow` (`mode: "all"`) or keeps the longest fitting prefix inline
  (`mode: "partial"`, degrading to `"all"` if zero items fit).
- Assigns leading, trailing, consecutive, and boundary `<hr>` elements to the
  unmatched `none` slot so dividers disappear cleanly without touching `hidden`.
- Guards vertical `max-height` containers against cascading collapse when
  `height: auto` shrinks to the remaining inline items.
- Preserves keyboard focus across resizes by moving focus to the trigger when a
  focused inline item overflows, or closing the popover and focusing the item
  inline when it returns.
- On disable or disconnect, removes every `slot` assignment it made and clears
  its observers and caches.
