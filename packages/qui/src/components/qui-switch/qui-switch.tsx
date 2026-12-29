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
} from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { CheckedState } from "../shared/controllers";

import { CheckIcon } from "../qui-icon/icons";
import { CheckableController } from "../shared/controllers";
import {
  CheckableControlMixin,
  ControllerHostMixin,
  FormControlMixin,
  ShadowStylesMixin,
} from "../shared/mixins";
import { focusableInputOverlay, focusRing } from "../shared/styles";

const styles = {
  host: css({ display: "inline-flex" }),
  root: css({
    pos: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: "2",
    cursor: "pointer",
    userSelect: "none",
    "&[data-disabled]": { cursor: "not-allowed", opacity: 0.38 },
  }),
  control: css({
    pos: "relative",
    display: "inline-flex",
    flexShrink: 0,
    w: "12",
    h: "8",
    rounded: "full",
    borderWidth: "0.5",
    borderStyle: "solid",
    borderColor: `var(--qui-switch-outline-color, ${token("colors.outline")})`,
    bgColor: `var(--qui-switch-track-color, ${token("colors.surfaceContainerHighest")})`,
    transition: "background-color 150ms ease, border-color 150ms ease",
    "[data-state=checked] > &": {
      bgColor: `var(--qui-switch-checked-track-color, ${token("colors.primary")})`,
      borderColor: `var(--qui-switch-checked-track-color, ${token("colors.primary")})`,
    },
    "[data-state][data-invalid] > &": {
      borderColor: `var(--qui-switch-error-color, ${token("colors.error")})`,
    },
    "label:has(:focus-visible) > &": {
      ...focusRing,
      ringColor: `var(--qui-switch-focus-ring-color, ${token("colors.primary")})`,
    },
  }),
  thumb: css({
    pos: "absolute",
    insetBlockStart: "50%",
    start: "1.5",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    w: "4",
    h: "4",
    rounded: "full",
    overflow: "hidden",
    color: `var(--qui-switch-thumb-icon-color, ${token("colors.primary")})`,
    bgColor: `var(--qui-switch-thumb-color, ${token("colors.outline")})`,
    transform: "translateY(-50%)",
    transition:
      "inset-inline-start 150ms ease, width 150ms ease, height 150ms ease, background-color 150ms ease",
    "--thumb-icon-opacity": "0",
    "[data-state=checked] &": {
      start: "calc(100% - 1.65rem)",
      w: "6",
      h: "6",
      bgColor: `var(--qui-switch-checked-thumb-color, ${token("colors.onPrimary")})`,
      "--thumb-icon-opacity": "1",
    },
  }),
  thumbIcon: css({
    opacity: "var(--thumb-icon-opacity)",
    transition: "opacity 150ms ease",
  }),
  label: css({
    cursor: "pointer",
    textStyle: "sm",
    fontWeight: "medium",
    color: `var(--qui-switch-label-color, ${token("colors.onSurface")})`,
  }),
  input: css(focusableInputOverlay),
};

/**
 * MD3 switch.
 *
 * @slot - Label content. Falls back to the `label` prop.
 */
@Component({
  tag: "qui-switch",
  encapsulation: { type: "shadow" },
})
export class QuiSwitch extends Mixin(
  ShadowStylesMixin,
  CheckableControlMixin,
  ControllerHostMixin,
  FormControlMixin,
) {
  @Element() host!: HTMLQuiSwitchElement;
  @AttachInternals() internals!: ElementInternals;

  /** The controlled checked state. Leave unset for an uncontrolled switch. */
  @Prop() checked?: boolean;
  /** The initial checked state for an uncontrolled switch. */
  @Prop() defaultChecked?: boolean;

  /** Emitted whenever the checked state changes. */
  @Event({ eventName: "checkedchange" }) checkedChange!: EventEmitter<{ checked: boolean }>;

  protected readonly checkable = new CheckableController(this, {
    getChecked: (): boolean | undefined => this.checked,
    getDefaultChecked: (): boolean | undefined => this.defaultChecked,
    supportsIndeterminate: false,
    isDisabled: (): boolean => this.form.isDisabled,
    isReadOnly: (): boolean => this.form.isReadOnly,
    onChange: (checked: CheckedState): void => {
      this.checkedChange.emit({ checked: checked === true });
      this.form.sync();
    },
  });

  /** Returns the current checked state, including uncontrolled changes. */
  @Method()
  async getChecked(): Promise<boolean> {
    return this.checkable.isChecked;
  }

  render(): VNode {
    return (
      <Host class={styles.host}>
        <label {...this.stateAttrs} class={styles.root} part="root">
          <input
            {...this.form.controlProps}
            ref={(el) => {
              this.inputEl = el;
              this.checkable.setInput(el);
            }}
            onChange={this.checkable.handleChange}
            type="checkbox"
            // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- a checkbox input exposes its own checked state; ARIA in HTML forbids aria-checked here, and upstream jsx-a11y exempts this pattern.
            role="switch"
            value={this.submitValue}
            class={styles.input}
            part="input"
          />
          <span aria-hidden="true" class={styles.control} part="control">
            <span class={styles.thumb} part="thumb">
              <span class={styles.thumbIcon}>
                <CheckIcon />
              </span>
            </span>
          </span>
          <span
            ref={(el) => {
              this.labelEl = el;
            }}
            class={styles.label}
            part="label"
          >
            <slot>{this.label}</slot>
          </span>
        </label>
      </Host>
    );
  }
}
