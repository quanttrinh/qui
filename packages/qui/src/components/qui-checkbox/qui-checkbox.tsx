import type { EventEmitter, VNode } from "@stencil/core";

import {
  AttachInternals,
  Component,
  Element,
  Event,
  h,
  Host,
  Method,
  Mixin,
  Prop,
  Watch,
} from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { CheckedState } from "../shared/controllers";

import { CheckIcon, RemoveIcon } from "../qui-icon/icons";
import { CheckableController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import {
  CheckableControlMixin,
  ControllerHostMixin,
  FormControlMixin,
  ShadowStylesMixin,
} from "../shared/mixins";
import { focusableInputOverlay, focusRing, requiredIndicatorStyle } from "../shared/styles";

const styles = {
  host: css({ display: "inline-flex" }),
  root: css({
    pos: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: "2",
    minH: "11",
    cursor: "pointer",
    userSelect: "none",
    "&[data-disabled]": { cursor: "not-allowed", opacity: 0.38 },
  }),
  control: css({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    w: "5",
    h: "5",
    rounded: "sm",
    borderWidth: "0.5",
    borderStyle: "solid",
    borderColor: `var(--qui-checkbox-outline-color, ${token("colors.outline")})`,
    color: "transparent",
    bgColor: "transparent",
    transition: "background-color 150ms, border-color 150ms, color 150ms",
    "&:hover": {
      borderColor: `var(--qui-checkbox-hover-outline-color, ${token("colors.onSurface")})`,
    },
    _checked: {
      borderColor: `var(--qui-checkbox-checked-color, ${token("colors.primary")})`,
      bgColor: `var(--qui-checkbox-checked-color, ${token("colors.primary")})`,
      color: `var(--qui-checkbox-checked-text-color, ${token("colors.onPrimary")})`,
    },
    _indeterminate: {
      borderColor: `var(--qui-checkbox-checked-color, ${token("colors.primary")})`,
      bgColor: `var(--qui-checkbox-checked-color, ${token("colors.primary")})`,
      color: `var(--qui-checkbox-checked-text-color, ${token("colors.onPrimary")})`,
    },
    _invalid: {
      borderColor: `var(--qui-checkbox-error-color, ${token("colors.error")})`,
    },
    _focusVisible: {
      ...focusRing,
      ringColor: `var(--qui-checkbox-focus-ring-color, ${token("colors.primary")})`,
    },
  }),
  indicator: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    textStyle: "sm",
    lineHeight: "none",
  }),
  label: css({
    cursor: "pointer",
    textStyle: "sm",
    fontWeight: "medium",
    color: `var(--qui-checkbox-label-color, ${token("colors.onSurface")})`,
  }),
  input: css(focusableInputOverlay),
};

/**
 * MD3 checkbox.
 *
 * @slot - Label content. Falls back to the `label` prop.
 */
@Component({
  tag: "qui-checkbox",
  encapsulation: { type: "shadow" },
})
export class QuiCheckbox extends Mixin(
  ShadowStylesMixin,
  CheckableControlMixin,
  ControllerHostMixin,
  FormControlMixin,
) {
  @Element() host!: HTMLQuiCheckboxElement;
  @AttachInternals() internals!: ElementInternals;

  /** The controlled checked state. Leave unset for an uncontrolled checkbox. */
  @Prop({ mutable: true }) checked?: CheckedState;
  /** The initial checked state for an uncontrolled checkbox. */
  @Prop() defaultChecked?: CheckedState;
  /** Renders the indeterminate state instead of checked/unchecked. */
  @Prop() indeterminate = false;

  /** Emitted whenever the checked state changes. */
  @Event({ eventName: "checkedchange" }) checkedChange!: EventEmitter<{ checked: CheckedState }>;

  protected readonly scope = "checkbox";
  protected readonly checkable = new CheckableController(this, {
    getChecked: (): CheckedState | undefined => this.checked,
    getDefaultChecked: (): CheckedState | undefined => this.defaultChecked,
    getIndeterminate: (): boolean => this.indeterminate,
    isDisabled: (): boolean => this.form.isDisabled,
    isReadOnly: (): boolean => this.form.isReadOnly,
    onChange: (checked: CheckedState): void => {
      this.checkedChange.emit({ checked });
      this.form.sync();
    },
  });

  protected applyChecked(checked: CheckedState): void {
    this.checked = checked;
  }

  /** Returns the current checked state, including uncontrolled changes. */
  @Method()
  async getChecked(): Promise<CheckedState> {
    return this.checkable.checked;
  }

  @Watch("indeterminate")
  syncIndeterminate(): void {
    this.form.sync();
  }

  render(): VNode {
    const { isChecked: checked, isIndeterminate: indeterminate } = this.checkable;
    const { stateAttrs } = this;

    return (
      <Host class={styles.host}>
        <label
          data-scope={this.scope}
          data-part="root"
          {...stateAttrs}
          htmlFor={this.inputId}
          class={styles.root}
          part="root"
        >
          <span
            data-scope={this.scope}
            data-part="control"
            {...stateAttrs}
            aria-hidden="true"
            class={styles.control}
            part="control"
          >
            <span
              data-scope={this.scope}
              data-part="indicator"
              {...stateAttrs}
              hidden={!checked && !indeterminate}
              class={styles.indicator}
              part="indicator"
            >
              {indeterminate ? <RemoveIcon /> : <CheckIcon />}
            </span>
          </span>
          <span
            ref={(el) => {
              this.labelEl = el;
            }}
            data-scope={this.scope}
            data-part="label"
            {...stateAttrs}
            id={this.labelId}
            class={styles.label}
            part="label"
          >
            <slot>{this.label}</slot>
            <span
              data-scope={this.scope}
              data-part="required-indicator"
              aria-hidden="true"
              data-required={dataAttr(this.form.isRequired)}
              class={requiredIndicatorStyle}
              part="required-indicator"
            >
              *
            </span>
          </span>
          <input
            {...this.inputProps}
            ref={(el) => {
              this.inputEl = el;
              this.checkable.setInput(el);
            }}
            onChange={this.checkable.handleChange}
            onFocus={this.checkable.handleFocus}
            onBlur={this.checkable.handleBlur}
            type="checkbox"
            value={this.submitValue}
            aria-required={this.form.isRequired ? "true" : undefined}
            aria-labelledby={this.labelId}
            class={styles.input}
            part="input"
          />
        </label>
      </Host>
    );
  }
}
