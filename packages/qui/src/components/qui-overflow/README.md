# `qui-overflow`

Lays out arbitrary controls in a row or column and moves trailing items into a
disclosure popover when space runs out. Supports both partial overflow and
all-or-nothing (hamburger) collapse.

For action menus with arrow-key navigation, use
[`qui-menu`](../qui-menu/README.md). For page links with `aria-current`, use
[`qui-nav`](../qui-nav/README.md).

## Tags

| Tag            | Summary                                         |
| -------------- | ----------------------------------------------- |
| `qui-overflow` | Container, overflow trigger, and floating panel |

## Usage

### Partial overflow

Keeps as many items inline as fit alongside the trigger, and moves the rest into
the popover.

```html
<qui-overflow>
    <qui-button slot="trigger" variant="text" icon-only accessible-label="More actions">
        ⋯
    </qui-button>
    <qui-button>Save</qui-button>
    <qui-button variant="outlined">Duplicate</qui-button>
    <hr />
    <qui-switch>Auto-save</qui-switch>
</qui-overflow>
```

### Complete (hamburger) overflow

Shows every item inline when everything fits; otherwise collapses every item
into the popover and shows only the trigger.

```html
<qui-overflow collapse="all">
    <qui-button slot="trigger" variant="text" icon-only accessible-label="Menu"> ☰ </qui-button>
    <qui-button variant="text">Overview</qui-button>
    <qui-button variant="text">Scenes</qui-button>
    <qui-button variant="text">Outputs</qui-button>
</qui-overflow>
```

### Vertical rail

Give the container a definite height (or `max-height`) so trailing items
overflow into a popover beside the rail (`placement` defaults to `"end-end"`).

```html
<qui-overflow orientation="vertical" style="height: 220px">
    <qui-button slot="trigger" variant="text" icon-only accessible-label="More tools">
        ⋯
    </qui-button>
    <qui-button variant="text">Select</qui-button>
    <qui-button variant="text">Cut</qui-button>
    <qui-button variant="text">Fade</qui-button>
    <qui-button variant="text">Trim</qui-button>
</qui-overflow>
```

## Properties

| Tag            | Property      | Attribute     | Type                         | Default                      | Description                                                                          |
| -------------- | ------------- | ------------- | ---------------------------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| `qui-overflow` | `orientation` | `orientation` | `"horizontal" \| "vertical"` | `"horizontal"`               | Direction of the inline list                                                         |
| `qui-overflow` | `collapse`    | `collapse`    | `"partial" \| "all"`         | `"partial"`                  | Keep a fitting prefix inline, or move all items into the popover when space runs out |
| `qui-overflow` | `placement`   | `placement`   | `PopoverPlacement`           | `"bottom-end"` / `"end-end"` | Preferred side and alignment of the popover (`"end-end"` when vertical)              |

## Events

| Tag            | Event            | Detail                                                      | Description                                                          |
| -------------- | ---------------- | ----------------------------------------------------------- | -------------------------------------------------------------------- |
| `qui-overflow` | `overflowchange` | `{ overflow: "none" \| "partial" \| "all", count: number }` | Emitted when the overflow state or count changes. It does not bubble |
| `qui-overflow` | `openchange`     | `{ open: boolean }`                                         | Emitted after the popover opens or closes. It does not bubble        |

## Methods

| Tag            | Method    | Returns         | Description                                  |
| -------------- | --------- | --------------- | -------------------------------------------- |
| `qui-overflow` | `show()`  | `Promise<void>` | Opens the popover when items are overflowing |
| `qui-overflow` | `close()` | `Promise<void>` | Closes the popover                           |

## Slots

| Tag            | Slot        | Description                                                |
| -------------- | ----------- | ---------------------------------------------------------- |
| `qui-overflow` | `trigger`   | A `qui-button` or native `<button>` that opens the popover |
| `qui-overflow` | _(default)_ | Arbitrary controls and `<hr>` dividers                     |

## CSS parts

| Tag            | Part      | Description                  |
| -------------- | --------- | ---------------------------- |
| `qui-overflow` | `root`    | Outer flex layout container  |
| `qui-overflow` | `list`    | Inline row or column wrapper |
| `qui-overflow` | `popover` | Floating disclosure panel    |

## CSS custom properties

| Property                       | Default                            | Description                      |
| ------------------------------ | ---------------------------------- | -------------------------------- |
| `--qui-overflow-gap`           | `8px`                              | Gap between inline items         |
| `--qui-overflow-popover-gap`   | `4px`                              | Gap between items in the popover |
| `--qui-overflow-surface-color` | `--md-sys-color-surface-container` | Popover background               |
| `--qui-overflow-border-color`  | `--md-sys-color-outline-variant`   | Popover border                   |

## Behavior

- Items stay in the light DOM and move via named slot assignment (`slot="overflow"`), so event listeners, form values, and framework state stay intact.
- Do not bind `slot` on child items yourself; `qui-overflow` manages it for every child except `slot="trigger"`.
- Before JavaScript runs, the list renders inline with scrolling (`overflow-x: auto` or `overflow-y: auto`) and the trigger starts hidden, keeping height steady during hydration.
- The popover is a native disclosure `popover="auto"`, not an ARIA `role="menu"`. Tab moves through controls normally.
- Escape, a click outside, focus leaving the host, or following an `<a>` link closes the popover. Switches, inputs, and buttons leave it open unless the app calls `close()`.
- Leading, trailing, consecutive, and boundary `<hr>` dividers are hidden automatically.
- If a focused inline item overflows during a resize, focus moves to the trigger. If a focused item inside an open popover returns inline, the popover closes and focuses that item.
- `qui-overflow` sets the trigger's `expanded` / `aria-expanded` state and labels the popover from the trigger.

## Related

- [`qui-menu`](../qui-menu/README.md) for strict action menus,
  [`qui-nav`](../qui-nav/README.md) for navigation links,
  [`qui-popover`](../qui-popover/README.md) for custom popovers
