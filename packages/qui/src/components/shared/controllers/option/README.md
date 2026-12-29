# Option controllers

`OptionListController` is the one controller `qui-select` and `qui-combobox`
create. It reads the component's props directly and connects the controllers
below, form state, and [`ListWindowController`](../list-window-controller/README.md).

| Controller                                                                        | Responsibility                                                  |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [`OptionSourceController`](./option-source-controller/README.md)                  | Where options come from: `items` prop or observed DOM children  |
| [`OptionSelectionController`](./option-selection-controller/README.md)            | Controlled/uncontrolled selection, single/multiple/deselectable |
| [`OptionListNavigationController`](./option-list-navigation-controller/README.md) | Open state, active item, keyboard navigation, reveal            |

Components use the parts through the controller (`list.navigation`,
`list.selection`, `list.source`), so it has no forwarding methods:

```ts
protected readonly list = new OptionListController(this, {
  getControl: () => this.inputEl,
  // Combobox only: narrow the options, and keep the text in step.
  filter: (items) => this.input.filter(items),
  onSelectionReplaced: () => this.showSelection(),
});
protected readonly form = this.list.form;

render() {
  return this.list.render({ status, onDismiss, onSelect });
}
```

`OptionControlMixin` declares the shared props and methods and expects the
controller in `list`.

## Interaction notes

- While the `open` prop is set the list follows it. Navigation compares the
  effective state before each render, so prop changes need no watcher.
- Selection and navigation both call `requestUpdate()` because the option list
  template reads open/active/selected state.
- When `items` is a property, the source returns it directly. With DOM children
  it caches the read and invalidates through a `MutationObserver`.
- `announceRows()` runs after each render and emits `optionrows` when the rendered
  rows differ from the last ones sent. Items compare by field, so an app that
  rebuilds `items` on every render does not loop.
- `OptionListNavigationController.hostDidRender` clears an active value that
  disappeared from the item list and reveals the active row when it changes.
