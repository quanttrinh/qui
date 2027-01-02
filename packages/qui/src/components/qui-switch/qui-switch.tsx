import type { VNode } from "@stencil/core";

import { AttachInternals, Component, Element, h, Host, Mixin } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { dataAttr } from "../shared/helpers/aria/attr";
import {
  CheckableControlMixin,
  ControllerHostMixin,
  FormControlMixin,
  ShadowStylesMixin,
} from "../shared/mixins";
import { focusableInputOverlay, focusRing, requiredIndicatorStyle } from "../shared/styles";

const styles = {
  host: css({ display: "inline-flex", verticalAlign: "middle" }),
  root: css({
    pos: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: "2",
    minH: "11",
    cursor: "pointer",
    userSelect: "none",
    "&[data-disabled]": { cursor: "not-allowed", opacity: 0.45 },
  }),
  control: css({
    pos: "relative",
    display: "inline-flex",
    flexShrink: 0,
    w: "46px",
    h: "27px",
    rounded: "full",
    borderWidth: "2px",
    borderStyle: "solid",
    borderColor: `var(--qui-switch-outline-color, ${token("colors.outline")})`,
    bgColor: `var(--qui-switch-track-color, transparent)`,
    transitionProperty: "background-color, border-color",
    transitionDuration: "state",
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
    insetBlock: "4px",
    start: "4px",
    aspectRatio: "square",
    rounded: "full",
    bgColor: `var(--qui-switch-thumb-color, ${token("colors.outline")})`,
    transitionProperty: "inset-inline-start, background-color",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
    "[data-state=checked] &": {
      start: "23px",
      bgColor: `var(--qui-switch-checked-thumb-color, ${token("colors.onPrimary")})`,
    },
  }),
  label: css({
    textStyle: "sm",
    fontWeight: "medium",
    color: `var(--qui-switch-label-color, ${token("colors.onSurface")})`,
  }),
  input: css(focusableInputOverlay),
};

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
            <span class={styles.thumb} part="thumb" />
          </span>
          <span
            ref={(el) => {
              this.labelEl = el;
            }}
            class={styles.label}
            part="label"
          >
            <slot />
            <span
              aria-hidden="true"
              data-required={dataAttr(this.form.isRequired)}
              class={requiredIndicatorStyle}
              part="required-indicator"
            >
              *
            </span>
          </span>
        </label>
      </Host>
    );
  }
}
