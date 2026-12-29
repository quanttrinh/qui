import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Method, Prop } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { focusElement } from "../shared/helpers/dom/focus";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { focusableInputOverlay, focusRing } from "../shared/styles";
import { radioGroupContext } from "./context";

const styles = {
  host: css({ display: "block" }),
  item: css({
    pos: "relative",
    display: "flex",
    alignItems: "center",
    gap: "2",
    cursor: "pointer",
    userSelect: "none",
    "&[data-disabled]": { cursor: "not-allowed", opacity: 0.45 },
  }),
  control: css({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    w: "5",
    h: "5",
    rounded: "full",
    borderWidth: "2px",
    borderStyle: "solid",
    borderColor: `var(--qui-radio-outline-color, ${token("colors.outline")})`,
    transitionProperty: "background-color, border-color",
    transitionDuration: "state",
    "[data-state=checked] > &": {
      borderColor: `var(--qui-radio-checked-color, ${token("colors.primary")})`,
      bgColor: `var(--qui-radio-checked-color, ${token("colors.primary")})`,
      "&::after": {
        content: '""',
        w: "2",
        h: "2",
        rounded: "full",
        bgColor: `var(--qui-radio-dot-color, ${token("colors.onPrimary")})`,
      },
    },
    "[data-state][data-invalid] > &": {
      borderColor: `var(--qui-radio-error-color, ${token("colors.error")})`,
    },
    "label:has(:focus-visible) > &": {
      ...focusRing,
      ringColor: `var(--qui-radio-focus-ring-color, ${token("colors.primary")})`,
    },
  }),
  label: css({
    textStyle: "sm",
    fontWeight: "medium",
    color: `var(--qui-radio-label-color, ${token("colors.onSurface")})`,
  }),
  input: css(focusableInputOverlay),
};

/**
 * A single radio option inside `qui-radio-group`.
 *
 * @slot - Label content. Falls back to the `label` prop.
 */
@Component({
  tag: "qui-radio",
  encapsulation: { type: "shadow" },
})
export class QuiRadio extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiRadioElement;

  /** The value submitted when this item is selected. */
  @Prop() value!: string;
  /** Disables this option. */
  @Prop() disabled = false;
  /** Marks this option invalid. */
  @Prop() invalid = false;
  /** Plain-text label fallback when no slot content is supplied. */
  @Prop() label?: string;

  private inputEl?: HTMLInputElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: radioGroupContext,
    select: (group) => {
      const disabled = this.disabled || (group?.form.isDisabled ?? false);
      return {
        checked: group?.isSelected(this.value) ?? false,
        disabled,
        // Native radios have no read-only state.
        locked: disabled || (group?.form.isReadOnly ?? false),
        invalid: this.invalid || (group?.form.isInvalid ?? false),
        tabStop: group === undefined || group.tabStop() === this.inputEl,
      };
    },
  });

  componentDidRender(): void {
    super.componentDidRender();
    const { inputEl } = this;
    if (inputEl === undefined) {
      return;
    }
    const { checked, locked } = this.contextPart.selected;
    inputEl.checked = checked;
    // Registering again after `locked` changes lets the group pick a new tab stop.
    this.contextPart.register([this.value, inputEl, locked], (group) =>
      group.inputs.add(this.value, this.host, inputEl),
    );
  }

  /** Moves focus to the internal native radio input. */
  @Method()
  async focusControl(options?: FocusOptions): Promise<void> {
    await focusElement(this.inputEl, options);
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const group = this.contextPart.context;
    if (group === undefined) {
      return;
    }
    group.select(this.value);
    if (!group.isSelected(this.value)) {
      // A controlled group kept its value, so undo the native check.
      event.preventDefault();
    }
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.contextPart.context?.handleKeyDown(event, this.value);
  };

  render(): VNode {
    const { checked, disabled, invalid, locked, tabStop } = this.contextPart.selected;

    return (
      <Host class={styles.host}>
        {/* The label text is slotted, which the rule cannot see. */}
        {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control */}
        <label
          data-state={checked ? "checked" : "unchecked"}
          data-disabled={dataAttr(disabled)}
          data-invalid={dataAttr(invalid)}
          class={styles.item}
          part="root"
        >
          <span aria-hidden="true" class={styles.control} part="control" />
          <span class={styles.label} part="label">
            <slot>{this.label}</slot>
          </span>
          <input
            ref={(el) => {
              this.inputEl = el;
            }}
            type="radio"
            value={this.value}
            checked={checked}
            disabled={locked}
            tabIndex={tabStop ? 0 : -1}
            class={styles.input}
            onClick={this.handleClick}
            onKeyDown={this.handleKeyDown}
          />
        </label>
      </Host>
    );
  }
}
