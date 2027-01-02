# `qui-slider`

Slider. Form-associated, with a single thumb or a two-thumb range, horizontal or
vertical.

## Tags

| Tag          | Summary                |
| ------------ | ---------------------- |
| `qui-slider` | Single or range slider |

## Usage

```html
<qui-field>
    <qui-field-label>Gain</qui-field-label>
    <qui-slider name="gain" default-value="24" min="0" max="60"></qui-slider>
</qui-field>

<qui-slider
    range
    name="price"
    min="0"
    max="100"
    default-value="20"
    default-value-end="80"
    accessible-label="Minimum price"
    end-accessible-label="Maximum price"
></qui-slider>
```

## Properties

| Tag          | Property             | Attribute              | Type                         | Default        | Description                                                      |
| ------------ | -------------------- | ---------------------- | ---------------------------- | -------------- | ---------------------------------------------------------------- |
| `qui-slider` | `min`                | `min`                  | `number`                     | `0`            | Lower bound of the range                                         |
| `qui-slider` | `max`                | `max`                  | `number`                     | `100`          | Upper bound of the range                                         |
| `qui-slider` | `step`               | `step`                 | `number`                     | `1`            | Amount each step changes the value                               |
| `qui-slider` | `value`              | `value`                | `number`                     | —              | Controlled value, or the start of a range                        |
| `qui-slider` | `defaultValue`       | `default-value`        | `number`                     | —              | Initial value for an uncontrolled slider                         |
| `qui-slider` | `range`              | `range`                | `boolean`                    | `false`        | Shows a second thumb for a range                                 |
| `qui-slider` | `valueEnd`           | `value-end`            | `number`                     | —              | Controlled end value of a range                                  |
| `qui-slider` | `defaultValueEnd`    | `default-value-end`    | `number`                     | —              | Initial end value for an uncontrolled range                      |
| `qui-slider` | `orientation`        | `orientation`          | `"horizontal" \| "vertical"` | `"horizontal"` | Axis the slider moves along                                      |
| `qui-slider` | `accessibleLabel`    | `accessible-label`     | `string`                     | —              | Accessible name for the slider, or the start thumb of a range    |
| `qui-slider` | `endAccessibleLabel` | `end-accessible-label` | `string`                     | —              | Accessible name for the end thumb; defaults to `accessibleLabel` |
| `qui-slider` | `invalid`            | `invalid`              | `boolean`                    | `false`        | Marks the slider invalid; ignored inside a `qui-field`           |
| `qui-slider` | `disabled`           | `disabled`             | `boolean`                    | `false`        | Disables the slider                                              |
| `qui-slider` | `readOnly`           | `read-only`            | `boolean`                    | `false`        | Makes the slider read-only; ignored inside a `qui-field`         |
| `qui-slider` | `required`           | `required`             | `boolean`                    | `false`        | Marks the slider required; ignored inside a `qui-field`          |
| `qui-slider` | `name`               | `name`                 | `string`                     | —              | Form field name                                                  |

## Events

| Tag          | Event         | Detail                 | Description              |
| ------------ | ------------- | ---------------------- | ------------------------ |
| `qui-slider` | `valuechange` | `{ value, endValue? }` | Emitted after every edit |

## Methods

| Tag          | Method                   | Returns                               | Description                                  |
| ------------ | ------------------------ | ------------------------------------- | -------------------------------------------- |
| `qui-slider` | `focusControl(options?)` | `Promise<void>`                       | Focuses the start or single thumb            |
| `qui-slider` | `getValue()`             | `Promise<number \| [number, number]>` | Current value, or `[start, end]` for a range |

## Slots

None.

## CSS parts

| Tag          | Part    | Description                          |
| ------------ | ------- | ------------------------------------ |
| `qui-slider` | `root`  | Slider wrapper and pointer target    |
| `qui-slider` | `track` | Track line and thumb positioning box |
| `qui-slider` | `fill`  | Filled part of the track             |
| `qui-slider` | `thumb` | One thumb per value                  |
| `qui-slider` | `input` | Hidden native range input            |

## CSS custom properties

| Property                        | Default                                    | Description                  |
| ------------------------------- | ------------------------------------------ | ---------------------------- |
| `--qui-slider-track-color`      | `--md-sys-color-surface-container-highest` | Unfilled track               |
| `--qui-slider-fill-color`       | `--md-sys-color-primary`                   | Filled track                 |
| `--qui-slider-thumb-color`      | `--md-sys-color-primary`                   | Thumb                        |
| `--qui-slider-error-color`      | `--md-sys-color-error`                     | Fill and thumb while invalid |
| `--qui-slider-focus-ring-color` | `--md-sys-color-primary`                   | Focus ring                   |
| `--qui-slider-thumb-size`       | `20px`                                     | Thumb size                   |
| `--qui-slider-track-size`       | `4px`                                      | Track thickness              |

## Behavior

- The native range input owns keyboard focus, accessibility, and form semantics.
  Arrow keys, `PageUp`, `PageDown`, `Home`, and `End` change the value; the
  horizontal arrows follow right-to-left direction.
- A vertical slider grows upward: the minimum sits at the bottom and the maximum
  at the top.
- `range` shows two thumbs. The start value cannot pass the end value, and the
  end value cannot pass the start value. Both values submit under `name`, as
  with two native range inputs.
- `value` and `valueEnd` follow the state-prop rule; form reset and restore only
  change internal state.
- Disabled and read-only sliders do not change from pointer or keyboard input.
- Works with `qui-field`; field state overrides local disabled, invalid, and
  required.

## Related

- [`qui-field`](../qui-field/README.md), [`qui-number-input`](../qui-number-input/README.md)
