# `qui-menu`

Opens a menu of actions from a button. For links between pages, use
[`qui-nav`](../qui-nav/README.md).

## Tags

| Tag             | Summary          |
| --------------- | ---------------- |
| `qui-menu`      | Trigger and menu |
| `qui-menu-item` | One action       |

## Usage

```html
<qui-menu>
    <qui-button slot="trigger">Scene actions</qui-button>
    <qui-menu-item id="rename">Rename</qui-menu-item>
    <hr />
    <qui-menu-item destructive>Delete</qui-menu-item>
</qui-menu>
```

```ts
document.querySelector("#rename").addEventListener("click", rename);
```

## Properties

| Tag             | Property      | Attribute     | Type               | Default          | Description                                      |
| --------------- | ------------- | ------------- | ------------------ | ---------------- | ------------------------------------------------ |
| `qui-menu`      | `placement`   | `placement`   | `PopoverPlacement` | `"bottom-start"` | Preferred side and alignment                     |
| `qui-menu-item` | `disabled`    | `disabled`    | `boolean`          | `false`          | Disables the action                              |
| `qui-menu-item` | `destructive` | `destructive` | `boolean`          | `false`          | Marks an action that deletes or cannot be undone |

## Events

| Tag             | Event        | Detail              | Description                                                |
| --------------- | ------------ | ------------------- | ---------------------------------------------------------- |
| `qui-menu`      | `openchange` | `{ open: boolean }` | Emitted after the menu opens or closes. It does not bubble |
| `qui-menu-item` | `click`      | —                   | The native event. The menu is already closed               |

## Methods

| Tag        | Method    | Returns         | Description                               |
| ---------- | --------- | --------------- | ----------------------------------------- |
| `qui-menu` | `show()`  | `Promise<void>` | Opens the menu and focuses its first item |
| `qui-menu` | `close()` | `Promise<void>` | Closes the menu                           |

## Slots

| Tag             | Slot        | Description                           |
| --------------- | ----------- | ------------------------------------- |
| `qui-menu`      | `trigger`   | A `qui-button` or a native `<button>` |
| `qui-menu`      | _(default)_ | Items, and `<hr>` between groups      |
| `qui-menu-item` | _(default)_ | Label                                 |
| `qui-menu-item` | `prefix`    | Icon before the label                 |
| `qui-menu-item` | `suffix`    | Text at the end, such as a shortcut   |

## CSS parts

| Tag             | Part     | Description             |
| --------------- | -------- | ----------------------- |
| `qui-menu`      | `menu`   | Floating panel          |
| `qui-menu-item` | `item`   | Native button           |
| `qui-menu-item` | `suffix` | Content after the label |

## CSS custom properties

| Property                       | Default                                    | Description                   |
| ------------------------------ | ------------------------------------------ | ----------------------------- |
| `--qui-menu-surface-color`     | `--md-sys-color-surface-container`         | Panel background              |
| `--qui-menu-border-color`      | `--md-sys-color-outline-variant`           | Panel border                  |
| `--qui-menu-item-color`        | `--md-sys-color-on-surface`                | Item text                     |
| `--qui-menu-item-active-color` | `--md-sys-color-surface-container-highest` | Background of the active item |

## Behavior

- A click opens the menu. Enter, Space and Down Arrow open it on the first item, and
  Up Arrow on the last.
- Arrow keys, Home and End move between enabled items and wrap around. A letter jumps to
  the next item that starts with it.
- Escape, Tab, a click elsewhere or an action closes the menu. Focus returns to the
  trigger, unless a click moved it.
- Shortcut text is only a hint. Handle the keys in the app.
- `qui-menu` sets the trigger's ARIA state. A custom trigger component needs the
  `haspopup` and `expanded` attributes of `qui-button`.
- It has no submenus, menu bars, checkable items or links.

## Related

- [`qui-popover`](../qui-popover/README.md) for other content,
  [`qui-select`](../qui-select/README.md) to choose a value
