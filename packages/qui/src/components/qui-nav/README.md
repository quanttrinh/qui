# `qui-nav`

Styles a list of links between pages. For actions, use
[`qui-menu`](../qui-menu/README.md).

## Tags

| Tag             | Summary                                              |
| --------------- | ---------------------------------------------------- |
| `qui-nav`       | Navigation landmark                                  |
| `qui-nav-group` | Links under a name, in a section or a floating panel |
| `qui-nav-item`  | Wrapper that styles a link inside other elements     |

## Usage

```html
<qui-nav accessible-label="Components">
    <a href="/" aria-current="page">Overview</a>
    <qui-nav-group>
        <span slot="label">Form controls</span>
        <a href="/input">Input</a>
        <a href="/select">Select</a>
    </qui-nav-group>
</qui-nav>

<qui-nav accessible-label="Site" orientation="horizontal">
    <a href="/" aria-current="page">Home</a>
    <a href="/guide">Guide</a>
</qui-nav>
```

### Custom layouts

Any element can go in a nav or a group, and the page styles it. Wrap a link in `qui-nav-item`
when it is not a direct child of either.

```html
<qui-nav accessible-label="Site" orientation="horizontal">
    <a href="/" aria-current="page">Home</a>
    <qui-nav-group>
        <span slot="label">Products <b>New</b></span>
        <div style="display: grid; grid-template-columns: 1fr 1fr; width: 420px">
            <qui-nav-item><a href="/mixer">Mixer</a></qui-nav-item>
            <qui-nav-item><a href="/adc">ADC board</a></qui-nav-item>
            <qui-card>Any component</qui-card>
        </div>
    </qui-nav-group>
    <qui-button size="sm" style="margin-inline-start: auto">Sign in</qui-button>
</qui-nav>
```

## Properties

| Tag             | Property          | Attribute          | Type                             | Default        | Description                                                        |
| --------------- | ----------------- | ------------------ | -------------------------------- | -------------- | ------------------------------------------------------------------ |
| `qui-nav`       | `accessibleLabel` | `accessible-label` | `string`                         | —              | Accessible name of the landmark                                    |
| `qui-nav`       | `orientation`     | `orientation`      | `"vertical" \| "horizontal"`     | `"vertical"`   | A column, or a row that scrolls or overflows                       |
| `qui-nav`       | `overflow`        | `overflow`         | `"scroll" \| "partial" \| "all"` | `"scroll"`     | Horizontal overflow mode: scroll, partial popover, or collapse all |
| `qui-nav`       | `placement`       | `placement`        | `PopoverPlacement`               | `"bottom-end"` | Preferred side and alignment of the overflow popover               |
| `qui-nav-group` | `defaultOpen`     | `default-open`     | `boolean`                        | `false`        | Opens a section at first; panels start closed                      |

## Events

| Tag       | Event            | Detail                                                      | Description                                                            |
| --------- | ---------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| `qui-nav` | `overflowchange` | `{ overflow: "none" \| "partial" \| "all", count: number }` | Emitted when the overflow state or count changes. It does not bubble   |
| `qui-nav` | `openchange`     | `{ open: boolean }`                                         | Emitted after the overflow popover opens or closes. It does not bubble |

## Methods

| Tag       | Method    | Returns         | Description                                 |
| --------- | --------- | --------------- | ------------------------------------------- |
| `qui-nav` | `show()`  | `Promise<void>` | Opens the overflow popover when overflowing |
| `qui-nav` | `close()` | `Promise<void>` | Closes the overflow popover                 |

## Slots

| Tag             | Slot        | Description                                                      |
| --------------- | ----------- | ---------------------------------------------------------------- |
| `qui-nav`       | `trigger`   | Overflow trigger button (used when `overflow` is not `"scroll"`) |
| `qui-nav`       | _(default)_ | Links, groups and any other element                              |
| `qui-nav-group` | _(default)_ | Links, groups and any other element                              |
| `qui-nav-group` | `label`     | Name of the group                                                |
| `qui-nav-item`  | _(default)_ | One `<a>`                                                        |

## CSS parts

| Tag             | Part        | Description                                   |
| --------------- | ----------- | --------------------------------------------- |
| `qui-nav`       | `nav`       | Native `<nav>`                                |
| `qui-nav`       | `list`      | Inline row wrapper when overflow is enabled   |
| `qui-nav`       | `popover`   | Overflow disclosure panel                     |
| `qui-nav-group` | `group`     | Native `<details>`, or the wrapper of a panel |
| `qui-nav-group` | `summary`   | Group header or button                        |
| `qui-nav-group` | `indicator` | Arrow                                         |
| `qui-nav-group` | `links`     | Section or panel around the content           |

## CSS custom properties

| Property                            | Default                                    | Description                    |
| ----------------------------------- | ------------------------------------------ | ------------------------------ |
| `--qui-nav-link-color`              | `--md-sys-color-on-surface-variant`        | Link and group text            |
| `--qui-nav-hover-color`             | `--md-sys-color-surface-container-highest` | Background on hover            |
| `--qui-nav-current-container-color` | `--md-sys-color-primary-container`         | Background of the current link |
| `--qui-nav-current-color`           | `--md-sys-color-on-primary-container`      | Text of the current link       |
| `--qui-nav-panel-color`             | `--md-sys-color-surface-container`         | Panel background               |
| `--qui-nav-panel-border-color`      | `--md-sys-color-outline-variant`           | Panel border                   |

## Behavior

- The links stay in the page, so they work without JavaScript and with any router. The app
  sets `aria-current`.
- Page styles for `a`, such as a reset, do not change the links. Use the properties above.
- In a vertical nav a group is a section, and one with the current link starts open. In a
  horizontal nav it is a panel under its button. A group inside a panel is a section.
- A closed group that holds the current link looks current itself.
- A panel closes on Escape, a click elsewhere, a followed link, or when focus leaves it. It
  stays open for other controls inside.
- Panels open on click, not on hover, so touch and keyboard work the same way.
- Tab moves between links, as in any page. There are no arrow keys, because this is
  [not an ARIA menu](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/).

## Related

- [`qui-tabs`](../qui-tabs/README.md) to switch content within a page
