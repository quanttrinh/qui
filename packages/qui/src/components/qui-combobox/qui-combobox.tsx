import type { EventEmitter, VNode } from "@stencil/core";

import {
  Mixin,
  AttachInternals,
  Component,
  Element,
  Event,
  h,
  Host,
  Prop,
  Watch,
} from "@stencil/core";

import type { PopoverDismissEvent } from "../qui-popover/qui-popover";
import type { OptionItem } from "../shared/helpers/option";
import type { ComboboxFilter, ComboboxFilterMode, ComboboxOption } from "./model";

import { UnfoldMoreIcon } from "../qui-icon/icons";
import { OptionListController } from "../shared/controllers/option";
import { ariaAttr, dataAttr } from "../shared/helpers/aria/attr";
import { LIST_ID, labelForValue, optionId } from "../shared/helpers/option";
import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { OptionControlMixin } from "../shared/mixins/option-control";
import { ComboboxInputController } from "./input-controller";
import { comboboxStyles as styles } from "./styles";

/** Emitted whenever the selected values change. */
export interface ComboboxValueChangeDetails {
  value: string[];
  items: ComboboxOption[];
}

/** Emitted whenever the input value changes. */
export interface ComboboxInputDetails {
  inputValue: string;
  reason: string;
}

/** Emitted whenever the list opens or closes. */
export interface ComboboxOpenChangeDetails {
  open: boolean;
  reason: string;
}

function displayValueFor(
  items: readonly OptionItem[],
  values: readonly string[],
  multiple: boolean,
): string {
  if (multiple) {
    return "";
  }
  const value = values.at(0);
  return value === undefined ? "" : labelForValue(items, value);
}

/**
 * MD3 combobox built on the native popover API. Provide options with
 * `qui-option` children or an `items` property.
 *
 * The list renders in the top layer with `popover="manual"` and is positioned
 * with JavaScript, so it does not depend on CSS anchor positioning.
 */
@Component({
  tag: "qui-combobox",
  encapsulation: { type: "shadow" },
  // Hide slotted content until the element is defined; SSR hosts carry `.hydrated`.
  globalStyle: "qui-combobox:not(:defined):not(.hydrated) { display: none !important; }",
})
export class QuiCombobox extends Mixin(
  ShadowStylesMixin,
  OptionControlMixin,
  ControllerHostMixin,
  FormControlMixin,
) {
  @Element() host!: HTMLQuiComboboxElement;
  @AttachInternals() internals!: ElementInternals;

  /** The controlled input value. */
  @Prop() inputValue?: string;
  /** The initial input value. */
  @Prop() defaultInputValue = "";
  /** Placeholder text. */
  @Prop() placeholder?: string;
  /** Whether clicking the input opens the list. */
  @Prop() openOnClick = false;
  /** Whether typing opens the list. Defaults to `true`. */
  @Prop() openOnChange?: boolean;
  /** Whether custom input values are committed as selections. */
  @Prop() allowCustomValue = false;
  /** Whether keyboard navigation wraps around. Defaults to `true`. */
  @Prop() loopFocus?: boolean;
  /**
   * Custom matcher for the visible options. Property-only. Receives each item
   * and the trimmed input value, and returns whether the item should be shown.
   */
  @Prop({ attribute: null }) filter?: ComboboxFilter;
  /**
   * Built-in matching strategy used when `filter` is not set. Set to `none`
   * when `items` is already filtered (for example by a server).
   */
  @Prop() filterMode: ComboboxFilterMode = "contains";
  /** Milliseconds to debounce query changes before filtering. */
  @Prop() filterDebounce = 0;
  /** Marks the option list as loading, e.g. while a remote query resolves. */
  @Prop() loading = false;
  /** Message shown when no option matches the current query. */
  @Prop() emptyText = "No results";
  /** Message shown while `loading` is set. */
  @Prop() loadingText = "Loading…";
  /** Emitted whenever the selected values change. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<ComboboxValueChangeDetails>;

  /** Emitted whenever the input value changes. */
  @Event({ eventName: "inputvaluechange" }) inputValueChange!: EventEmitter<ComboboxInputDetails>;

  /** Emitted whenever the list opens or closes. */
  @Event({ eventName: "openchange" }) openChange!: EventEmitter<ComboboxOpenChangeDetails>;

  private rootEl?: HTMLDivElement;
  private inputEl?: HTMLInputElement;
  protected readonly list: OptionListController = new OptionListController(this, {
    getRoot: () => this.rootEl,
    getControl: () => this.inputEl,
    filter: (items) => this.input.filter(items),
    onInvalidate: () => {
      this.invalidateFilter();
    },
    onSelectionReplaced: () => {
      this.showSelection();
    },
    onClosedByProp: () => {
      this.restoreInput("prop", true);
    },
  });
  protected readonly form = this.list.form;

  private readonly input = new ComboboxInputController(this, {
    getControlledValue: (): string | undefined => this.inputValue,
    getFilter: (): ComboboxFilter | undefined => this.filter,
    getFilterMode: (): ComboboxFilterMode => this.filterMode,
    getFilterDebounce: (): number => this.filterDebounce,
    onInputValueChange: (value: string, reason: string): void => {
      this.inputValueChange.emit({ inputValue: value, reason });
    },
    onQueryApplied: (): void => {
      this.list.window.scrollToStart();
      if (this.list.navigation.open) {
        this.list.navigation.edge("first");
      }
    },
  });

  componentWillLoad(): void {
    // Seed the query before controllers initialize.
    // A default-open list resolves its active item against the filtered set.
    this.input.initialize(this.defaultInputValue);
    super.componentWillLoad();
  }

  componentDidLoad(): void {
    super.componentDidLoad();
    this.syncInitialInput();
    this.form.sync();
  }

  @Watch("value")
  syncControlledValue(): void {
    if (this.inputValue === undefined && !this.multiple && !this.list.navigation.open) {
      this.showSelection();
    }
  }

  @Watch("inputValue")
  syncControlledInput(value?: string): void {
    this.input.syncControlled(value ?? "");
  }

  @Watch("items")
  invalidateItems(): void {
    this.list.source.invalidate();
    this.input.invalidate();
  }

  @Watch("filter")
  @Watch("filterMode")
  private invalidateFilter(): void {
    this.input.invalidate();
  }

  private get inputText(): string {
    return this.input.value;
  }

  /** The input text for the current selection. */
  private get selectionText(): string {
    return displayValueFor(this.list.source.items, this.list.selection.selected, this.multiple);
  }

  private showSelection(): void {
    this.input.showSelection(this.selectionText);
  }

  private syncInitialInput(): void {
    if (this.inputValue !== undefined || this.defaultInputValue !== "") {
      return;
    }
    this.showSelection();
  }

  private setInput(value: string, reason?: string): void {
    this.input.setText(value, reason);
  }

  private readonly handleInput = (event: Event): void => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    this.input.handleInput(input.value);
    if (this.openOnChange !== false) {
      this.openMenu("input");
    }
  };

  private readonly handleInputClick = (): void => {
    if (this.openOnClick && !this.list.navigation.open) {
      this.openMenu("input-click");
    }
  };

  private readonly handleTriggerClick = (): void => {
    if (this.form.isDisabled || this.form.isReadOnly) {
      return;
    }
    if (this.list.navigation.open) {
      this.closeMenu("trigger", true);
      return;
    }
    this.openMenu("trigger");
    this.inputEl?.focus();
  };

  private readonly handleFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    // Focus moves within the combobox (input → trigger or listbox) are internal.
    // Check the shadow root: host.contains() cannot see internal elements.
    if (
      next instanceof Node &&
      (this.host.contains(next) || (this.rootEl?.contains(next) ?? false))
    ) {
      return;
    }
    if (!this.list.navigation.open) {
      return;
    }
    this.commitCustomValue();
    this.closeMenu("blur", false);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.form.isDisabled || this.form.isReadOnly) {
      return;
    }
    if (this.list.navigation.handleNavigationKey({ event })) {
      return;
    }
    switch (event.key) {
      case "Enter": {
        this.handleEnter(event);
        break;
      }
      case "Escape": {
        if (this.list.navigation.open) {
          event.preventDefault();
          this.closeMenu("escape", true);
        }
        break;
      }
      case "Tab": {
        this.commitCustomValue();
        this.closeMenu("tab", false);
        break;
      }
      default: {
        break;
      }
    }
  };

  private handleEnter(event: KeyboardEvent): void {
    const active = this.list.navigation.activeValue;
    if (active !== undefined) {
      event.preventDefault();
      this.handleSelect(active);
      return;
    }
    if (this.allowCustomValue) {
      event.preventDefault();
      this.commitCustomValue();
      this.closeMenu("enter", false);
    }
  }

  private openMenu(reason: string): void {
    this.list.navigation.openMenu(reason);
  }

  private closeMenu(reason: string, restoreInput: boolean): void {
    if (!this.list.navigation.open) {
      return;
    }
    this.list.navigation.closeMenu(reason);
    this.restoreInput(reason, restoreInput);
  }

  /** Puts the selection's text back after closing, or clears a multiple query. */
  private restoreInput(reason: string, force: boolean): void {
    const display = this.selectionText;
    if (force || (!this.allowCustomValue && this.inputText !== display)) {
      this.setInput(display, reason);
    } else if (this.multiple) {
      this.setInput("", reason);
    }
    this.input.resetQuery();
  }

  private readonly handleSelect = (value: string): void => {
    const item = this.list.selection.select(value);
    if (item === undefined) {
      return;
    }
    if (this.multiple) {
      this.setInput("", "select");
      this.input.resetQuery();
    } else {
      this.setInput(item.label, "select");
      this.input.resetQuery();
      if (this.closeOnSelect !== false) {
        this.closeMenu("select", false);
      }
    }
  };

  private commitCustomValue(): void {
    const text = this.inputText.trim();
    if (!this.allowCustomValue || text === "") {
      return;
    }
    const match = this.list.source.items.find(
      (item) => item.label.toLowerCase() === text.toLowerCase(),
    );
    const value = match?.value ?? text;
    if (this.list.selection.selected.includes(value)) {
      return;
    }
    const next = this.multiple ? [...this.list.selection.selected, value] : [value];
    this.list.selection.apply(next);
    if (!this.multiple) {
      this.setInput(match?.label ?? text, "custom");
    }
  }

  private readonly handleDismiss = (event: CustomEvent<PopoverDismissEvent>): void => {
    if (event.detail.reason === "outside") {
      this.commitCustomValue();
    }
    this.closeMenu(event.detail.reason, event.detail.reason === "escape");
  };

  private statusText(total: number): string {
    if (this.loading) {
      return this.loadingText;
    }
    if (total === 0) {
      return this.emptyText;
    }
    return `${total} ${total === 1 ? "result" : "results"}`;
  }

  render(): VNode {
    const { navigation, visibleItems } = this.list;
    const { activeIndex, open: isOpen } = navigation;
    const { isDisabled, isReadOnly, isInvalid, isRequired } = this.form;

    return (
      <Host class={styles.host}>
        <div
          ref={(el) => {
            this.rootEl = el;
          }}
          class={styles.root}
          part="root"
          onFocusout={this.handleFocusOut}
        >
          <div
            class={styles.control}
            part="control"
            data-disabled={dataAttr(isDisabled)}
            data-invalid={dataAttr(isInvalid)}
          >
            <input
              ref={(el) => {
                this.inputEl = el;
              }}
              class={styles.input}
              part="input"
              role="combobox"
              type="text"
              autocomplete="off"
              spellcheck={false}
              placeholder={this.placeholder}
              value={this.inputText}
              disabled={isDisabled}
              readOnly={isReadOnly}
              aria-autocomplete="list"
              aria-haspopup="listbox"
              aria-controls={LIST_ID}
              aria-expanded={isOpen ? "true" : "false"}
              aria-activedescendant={optionId(activeIndex)}
              aria-invalid={ariaAttr(isInvalid)}
              aria-required={ariaAttr(isRequired)}
              onInput={this.handleInput}
              onClick={this.handleInputClick}
              onKeyDown={this.handleKeyDown}
            />
            <button
              class={styles.trigger}
              part="trigger"
              type="button"
              tabIndex={-1}
              aria-label="Toggle options"
              aria-haspopup="listbox"
              aria-expanded={isOpen ? "true" : "false"}
              aria-controls={LIST_ID}
              disabled={isDisabled || isReadOnly}
              onClick={this.handleTriggerClick}
            >
              <UnfoldMoreIcon />
            </button>
          </div>

          {this.list.render({
            status: this.statusText(visibleItems.length),
            loading: this.loading,
            onDismiss: this.handleDismiss,
            onSelect: this.handleSelect,
          })}
        </div>
      </Host>
    );
  }
}
