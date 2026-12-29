import type { EventEmitter, VNode } from "@stencil/core";

import { Mixin, AttachInternals, Component, Element, Event, h, Host, Prop } from "@stencil/core";

import type { OptionItem } from "../shared/helpers/option";

import { UnfoldMoreIcon } from "../qui-icon/icons";
import { OptionListController } from "../shared/controllers/option";
import { dataAttr } from "../shared/helpers/aria/attr";
import { LIST_ID, labelForValue, optionId } from "../shared/helpers/option";
import { ControllerHostMixin, FormControlMixin, ShadowStylesMixin } from "../shared/mixins";
import { OptionControlMixin } from "../shared/mixins/option-control";
import { selectStyles as styles } from "./styles";

/** A select option. */
export type SelectOption = OptionItem;

/** Emitted whenever the selected values change. */
export interface SelectValueChangeDetails {
  value: string[];
  items: SelectOption[];
}

/** Emitted whenever the list opens or closes. */
export interface SelectOpenChangeDetails {
  open: boolean;
  reason: string;
}

function labelsForValues(
  items: readonly OptionItem[],
  values: readonly string[],
  separator = ", ",
): string {
  return values.map((value) => labelForValue(items, value)).join(separator);
}

/**
 * MD3 select. Provide options with `qui-option` children or an `items`
 * property. The list and popover are shared with `qui-combobox`.
 */
@Component({
  tag: "qui-select",
  encapsulation: { type: "shadow" },
  // Hide slotted content until the element is defined; SSR hosts carry `.hydrated`.
  globalStyle: "qui-select:not(:defined):not(.hydrated) { display: none !important; }",
})
export class QuiSelect extends Mixin(
  ShadowStylesMixin,
  OptionControlMixin,
  ControllerHostMixin,
  FormControlMixin,
) {
  @Element() host!: HTMLQuiSelectElement;
  @AttachInternals() internals!: ElementInternals;

  /** Trigger text when no value is selected. */
  @Prop() placeholder = "Select an option";
  /** Whether keyboard navigation wraps. */
  @Prop() loopFocus = false;
  /** Whether selecting the current value clears it. */
  @Prop() deselectable = false;
  /** Message shown when there are no options. */
  @Prop() emptyText = "No options";

  /** Emitted whenever the selected values change. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<SelectValueChangeDetails>;

  /** Emitted whenever the list opens or closes. */
  @Event({ eventName: "openchange" }) openChange!: EventEmitter<SelectOpenChangeDetails>;

  private rootEl?: HTMLDivElement;
  private triggerEl?: HTMLButtonElement;
  private typeahead = "";
  private typeaheadTimer?: ReturnType<typeof setTimeout>;
  protected readonly list = new OptionListController(this, {
    getRoot: () => this.rootEl,
    getControl: () => this.triggerEl,
  });
  protected readonly form = this.list.form;

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
      this.typeaheadTimer = undefined;
    }
  }

  private get valueText(): string {
    const values = this.list.selection.selected;
    return values.length === 0 ? this.placeholder : labelsForValues(this.list.source.items, values);
  }

  private readonly handleTriggerClick = (): void => {
    if (this.form.isDisabled || this.form.isReadOnly) {
      return;
    }
    this.list.navigation.toggleMenu("trigger");
  };

  private readonly handleDismiss = (): void => {
    this.list.navigation.closeMenu("outside");
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.form.isDisabled || this.form.isReadOnly) {
      return;
    }
    if (this.list.navigation.handleNavigationKey({ event })) {
      return;
    }
    switch (event.key) {
      case "Enter":
      case " ": {
        this.handleActivate(event);
        break;
      }
      case "Escape": {
        if (this.list.navigation.open) {
          event.preventDefault();
          this.list.navigation.closeMenu("escape");
        }
        break;
      }
      case "Tab": {
        this.list.navigation.closeMenu("tab");
        break;
      }
      default: {
        this.handleTypeahead(event);
        break;
      }
    }
  };

  private handleActivate(event: KeyboardEvent): void {
    event.preventDefault();
    if (!this.list.navigation.open) {
      this.list.navigation.openMenu("keyboard");
      return;
    }
    if (this.list.navigation.activeValue !== undefined) {
      this.handleSelect(this.list.navigation.activeValue);
    }
  }

  private handleTypeahead(event: KeyboardEvent): void {
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    this.typeahead += event.key.toLowerCase();
    if (this.typeaheadTimer !== undefined) {
      clearTimeout(this.typeaheadTimer);
    }
    this.typeaheadTimer = setTimeout(() => {
      this.typeahead = "";
      this.typeaheadTimer = undefined;
    }, 500);
    const match = this.list.navigation.findByPrefix(this.typeahead);
    if (match !== undefined) {
      if (!this.list.navigation.open) {
        this.list.navigation.openMenu("typeahead");
      }
      this.list.navigation.setActive(match.value);
    }
  }

  private readonly handleSelect = (value: string): void => {
    const item = this.list.selection.select(value);
    if (item !== undefined && !this.multiple && this.closeOnSelect !== false) {
      this.list.navigation.closeMenu("select");
    }
  };

  render(): VNode {
    const { navigation, selection, visibleItems } = this.list;
    const { activeIndex, open } = navigation;
    const total = visibleItems.length;
    const status = total === 0 ? this.emptyText : `${total} ${total === 1 ? "option" : "options"}`;
    const placeholderShown = selection.selected.length === 0;

    return (
      <Host class={styles.host}>
        <div
          ref={(el) => {
            this.rootEl = el;
          }}
          class={styles.root}
          part="root"
        >
          <div class={styles.control} part="control">
            <button
              ref={(el) => {
                this.triggerEl = el;
              }}
              class={styles.trigger}
              part="trigger"
              type="button"
              role="combobox"
              aria-haspopup="listbox"
              aria-controls={LIST_ID}
              aria-expanded={open ? "true" : "false"}
              aria-activedescendant={optionId(activeIndex)}
              data-placeholder-shown={dataAttr(placeholderShown)}
              data-invalid={dataAttr(this.form.isInvalid)}
              data-disabled={dataAttr(this.form.isDisabled)}
              disabled={this.form.isDisabled}
              onClick={this.handleTriggerClick}
              onKeyDown={this.handleKeyDown}
            >
              <span class={styles.valueText} part="value-text">
                {this.valueText}
              </span>
              <span class={styles.indicator} part="indicator" data-state={open ? "open" : "closed"}>
                <UnfoldMoreIcon />
              </span>
            </button>
          </div>

          {this.list.render({
            status,
            onDismiss: this.handleDismiss,
            onSelect: this.handleSelect,
          })}
        </div>
      </Host>
    );
  }
}
