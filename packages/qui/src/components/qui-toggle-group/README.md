# `qui-toggle-group`

Toggle buttons in one fitted panel. Form-associated; single or multiple
selection.

## Tags

| Tag                | Summary                                      |
| ------------------ | -------------------------------------------- |
| `qui-toggle-group` | Group of toggle buttons with form submission |
| `qui-toggle`       | Toggle button inside a group                 |

## Usage

```html
<qui-toggle-group name="fader" default-value="pre" accessible-label="Fader">
    <qui-toggle value="pre">Pre-fader</qui-toggle>
    <qui-toggle value="post">Post-fader</qui-toggle>
</qui-toggle-group>

<form>
    <qui-toggle-group name="solo" multiple>
        <qui-toggle value="mute">Mute</qui-toggle>
        <qui-toggle value="solo">Solo</qui-toggle>
    </qui-toggle-group>
</form>
```

## Properties

| Tag                | Property          | Attribute          | Type                         | Default        | Description                                      |
| ------------------ | ----------------- | ------------------ | ---------------------------- | -------------- | ------------------------------------------------ |
| `qui-toggle-group` | `value`           | `value`            | `string \| string[]`         | —              | Controlled pressed values                        |
| `qui-toggle-group` | `defaultValue`    | `default-value`    | `string \| string[]`         | —              | Initial pressed values for an uncontrolled group |
| `qui-toggle-group` | `multiple`        | `multiple`         | `boolean`                    | `false`        | Allows more than one toggle to be pressed        |
| `qui-toggle-group` | `orientation`     | `orientation`      | `"horizontal" \| "vertical"` | `"horizontal"` | Layout orientation                               |
| `qui-toggle-group` | `accessibleLabel` | `accessible-label` | `string`                     | —              | Accessible name for the group                    |
| `qui-toggle-group` | `disabled`        | `disabled`         | `boolean`                    | `false`        | Disables the whole group                         |
| `qui-toggle-group` | `invalid`         | `invalid`          | `boolean`                    | `false`        | Marks the whole group invalid                    |
| `qui-toggle-group` | `required`        | `required`         | `boolean`                    | `false`        | Marks the whole group required                   |
| `qui-toggle-group` | `readOnly`        | `read-only`        | `boolean`                    | `false`        | Makes the whole group read-only                  |
| `qui-toggle-group` | `name`            | `name`             | `string`                     | —              | Form field name                                  |
| `qui-toggle`       | `value`           | `value`            | `string`                     | —              | Value submitted when pressed (required)          |
| `qui-toggle`       | `disabled`        | `disabled`         | `boolean`                    | `false`        | Disables this toggle                             |

## Events

| Tag                | Event         | Detail                | Description                                |
| ------------------ | ------------- | --------------------- | ------------------------------------------ |
| `qui-toggle-group` | `valuechange` | `{ value: string[] }` | Emitted whenever the pressed values change |

## Methods

| Tag                | Method                   | Returns             | Description                                          |
| ------------------ | ------------------------ | ------------------- | ---------------------------------------------------- |
| `qui-toggle-group` | `focusControl(options?)` | `Promise<void>`     | Focuses the pressed toggle or the first enabled      |
| `qui-toggle-group` | `getValue()`             | `Promise<string[]>` | Current pressed values, including uncontrolled edits |

## Slots

| Tag          | Slot        | Description   |
| ------------ | ----------- | ------------- |
| `qui-toggle` | _(default)_ | Label content |

## CSS parts

| Tag                | Part     | Description            |
| ------------------ | -------- | ---------------------- |
| `qui-toggle-group` | `root`   | Group wrapper          |
| `qui-toggle`       | `toggle` | Internal toggle button |

## CSS custom properties

| Property                                | Default                                    | Description                       |
| --------------------------------------- | ------------------------------------------ | --------------------------------- |
| `--qui-toggle-group-container-color`    | `--md-sys-color-surface-container-highest` | Group tray background             |
| `--qui-toggle-group-error-color`        | `--md-sys-color-error`                     | Invalid group ring                |
| `--qui-toggle-container-color`          | `transparent`                              | Unpressed toggle background       |
| `--qui-toggle-label-color`              | `--md-sys-color-on-surface`                | Unpressed toggle label            |
| `--qui-toggle-pressed-container-color`  | `--md-sys-color-primary`                   | Pressed toggle background         |
| `--qui-toggle-pressed-label-color`      | `--md-sys-color-on-primary`                | Pressed toggle label              |
| `--qui-toggle-focus-ring-color`         | `--md-sys-color-primary`                   | Focus ring on an unpressed toggle |
| `--qui-toggle-pressed-focus-ring-color` | `--md-sys-color-on-primary`                | Focus ring on a pressed toggle    |
| `--qui-toggle-state-layer-color`        | `currentColor`                             | Hover and press layer             |

## Behavior

- Single mode keeps one toggle pressed; pressing the pressed toggle again does
  not clear it. `multiple` allows independent presses.
- In HTML, `value` and `default-value` take one value. Set an array from
  JavaScript for several. `valuechange` and `getValue()` always give an array.
- Arrow keys move between enabled toggles; in single mode they also select the
  toggle they reach. `Home` and `End` move to the ends. In multiple mode arrows
  only move focus.
- Space and Enter toggle the focused button.
- Works with `qui-field`; field state overrides local disabled, invalid, and
  required.

## Related

- [`qui-button`](../qui-button/README.md), [`qui-radio`](../qui-radio/README.md), [`qui-field`](../qui-field/README.md)
