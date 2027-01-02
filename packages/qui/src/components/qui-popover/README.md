# `qui-popover`

Renders children in the top layer with the native popover API and positions them
next to an anchor with CSS anchor positioning.

## Tags

| Tag           | Summary                      |
| ------------- | ---------------------------- |
| `qui-popover` | Controlled top-layer popover |

## Usage

```html
<qui-button>Show levels</qui-button>
<qui-popover placement="bottom-start" open>Main output peaks at −6 dB.</qui-popover>
```

The popover opens next to its previous sibling. Set the `anchor` property to use another
element.

## Properties

| Tag           | Property    | Attribute         | Type               | Default          | Description                                |
| ------------- | ----------- | ----------------- | ------------------ | ---------------- | ------------------------------------------ |
| `qui-popover` | `open`      | `open`            | `boolean`          | `false`          | Whether the popover is visible             |
| `qui-popover` | `anchor`    | _(property only)_ | `HTMLElement`      | previous sibling | Anchor element                             |
| `qui-popover` | `placement` | `placement`       | `PopoverPlacement` | `"bottom-start"` | Preferred side and alignment               |
| `qui-popover` | `noFlip`    | `no-flip`         | `boolean`          | `false`          | Keep its side when space runs out          |
| `qui-popover` | `sameWidth` | `same-width`      | `boolean`          | `false`          | Match the anchor width                     |
| `qui-popover` | `offset`    | `offset`          | `PopoverSpace`     | `"sm"`           | Gap from the anchor                        |
| `qui-popover` | `padding`   | `padding`         | `PopoverSpace`     | `"md"`           | Minimum viewport-edge distance             |
| `qui-popover` | `maxHeight` | `max-height`      | `PopoverMaxHeight` | available space  | Maximum panel height                       |
| `qui-popover` | `bare`      | `bare`            | `boolean`          | `false`          | Remove default surface, border, and shadow |

| Type               | Values                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `PopoverSpace`     | `"none"`, `"sm"` (4px), `"md"` (8px), `"lg"` (16px)                                                                      |
| `PopoverMaxHeight` | `"sm"` (160px), `"md"` (320px), `"lg"` (480px)                                                                           |
| `PopoverPlacement` | `"bottom-start"`, `"bottom-end"`, `"top-start"`, `"top-end"`, `"end-start"`, `"end-end"`, `"start-start"`, `"start-end"` |

For any other size, leave the property out and set its CSS custom property in pixels.

## Events

| Tag           | Event     | Detail                              | Description                                                   |
| ------------- | --------- | ----------------------------------- | ------------------------------------------------------------- |
| `qui-popover` | `dismiss` | `{ reason: "outside" \| "escape" }` | Requests that the owner close the popover. It does not bubble |

## Slots

| Tag           | Slot        | Description     |
| ------------- | ----------- | --------------- |
| `qui-popover` | _(default)_ | Popover content |

## CSS parts

| Tag           | Part      | Description      |
| ------------- | --------- | ---------------- |
| `qui-popover` | `content` | Positioned panel |

## CSS custom properties

| Property                      | Default                            | Description                                        |
| ----------------------------- | ---------------------------------- | -------------------------------------------------- |
| `--qui-popover-surface-color` | `--md-sys-color-surface-container` | Panel background                                   |
| `--qui-popover-text-color`    | `--md-sys-color-on-surface`        | Panel text                                         |
| `--qui-popover-border-color`  | `--md-sys-color-outline-variant`   | Panel border                                       |
| `--qui-popover-offset`        | `4px`                              | Gap from the anchor, when `offset` is not set      |
| `--qui-popover-padding`       | `8px`                              | Viewport-edge distance, when `padding` is not set  |
| `--qui-popover-max-height`    | `100vh`                            | Maximum panel height, when `max-height` is not set |

## Behavior

- The popover is controlled: it never closes itself. Listen for `dismiss` and set
  `open` to `false`, or ignore a `reason` you do not want to close it.
- Positioning is native CSS anchor positioning (Baseline since December 2026):
  the anchor is passed to `showPopover({ source })`, so it works across shadow
  roots, and the browser keeps the panel attached on scroll and resize. The
  panel opens on the `placement` side, flips when it does not fit unless `no-flip` is set, slides into
  view when it is too wide for either edge, and shrinks to the remaining space
  only when neither side fits.
- Browsers without the final version of CSS anchor positioning (before Chrome 151,
  Safari 27 and Firefox 151) download [Floating UI](https://floating-ui.com),
  6.6 kB, when a popup first opens. It places the panel the same way. Other
  browsers never download it.
- Start and end follow the panel's own direction. Firefox 162 misplaces the
  panel when a section's `dir` differs from the page's.
- Focus stays where it was, unless the content has an element with `autofocus`.
- Escape closes only the popover, not a dialog around it.
- `anchor` is property-only and normally unnecessary because the previous
  sibling is used.

## Related

- [`qui-menu`](../qui-menu/README.md), [`qui-dialog`](../qui-dialog/README.md), [`qui-select`](../qui-select/README.md),
  [`qui-combobox`](../qui-combobox/README.md)
