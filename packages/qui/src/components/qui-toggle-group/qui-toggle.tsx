import type { VNode } from "@stencil/core";

import { Component, Element, h, Host, Method, Mixin, Prop } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { focusElement } from "../shared/helpers/dom/focus";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { focusRingInset } from "../shared/styles";
import { toggleGroupContext } from "./context";

const styles = {
  host: css({ display: "flex", flex: "1 1 auto" }),
  button: css({
    pos: "relative",
    isolation: "isolate",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "2",
    w: "full",
    h: "34px",
    px: "3.5",
    rounded: "control",
    // Keeps a visible edge in forced-colors mode without changing the 34px box height.
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "transparent",
    bgColor: "var(--qui-toggle-container-color, transparent)",
    color: `var(--qui-toggle-label-color, ${token("colors.onSurface")})`,
    font: "inherit",
    fontSize: "sm",
    fontWeight: "medium",
    whiteSpace: "nowrap",
    cursor: "pointer",
    userSelect: "none",
    overflow: "hidden",
    transitionProperty: "background-color, color",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
    "&[data-orientation=vertical]": { justifyContent: "flex-start" },
    "&::before": {
      content: '""',
      pos: "absolute",
      inset: "0",
      zIndex: "-1",
      bgColor: "var(--qui-toggle-state-layer-color, currentColor)",
      opacity: 0,
      pointerEvents: "none",
      transitionProperty: "opacity",
      transitionDuration: "state",
    },
    "&:hover:not(:disabled):not([aria-disabled=true])::before": { opacity: 0.08 },
    "&:active:not(:disabled):not([aria-disabled=true])::before": { opacity: 0.14 },
    "&:focus-visible": {
      ...focusRingInset,
      ringColor: `var(--qui-toggle-focus-ring-color, ${token("colors.primary")})`,
    },
    "&[aria-pressed=true]": {
      bgColor: `var(--qui-toggle-pressed-container-color, ${token("colors.primary")})`,
      color: `var(--qui-toggle-pressed-label-color, ${token("colors.onPrimary")})`,
      "&:focus-visible": {
        ringColor: `var(--qui-toggle-pressed-focus-ring-color, ${token("colors.onPrimary")})`,
      },
    },
    "&:disabled": {
      cursor: "not-allowed",
      color: "color-mix(in srgb, {colors.onSurface} 45%, transparent)",
    },
    "&[aria-pressed=true]:disabled": {
      bgColor: "color-mix(in srgb, {colors.onSurface} 12%, transparent)",
      color: "color-mix(in srgb, {colors.onSurface} 45%, transparent)",
    },
  }),
};

/** A toggle button inside `qui-toggle-group`. */
@Component({
  tag: "qui-toggle",
  encapsulation: { type: "shadow" },
})
export class QuiToggle extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiToggleElement;

  /** The value submitted when this toggle is pressed. */
  @Prop() value!: string;
  /** Disables this toggle. */
  @Prop() disabled = false;

  private buttonEl?: HTMLButtonElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: toggleGroupContext,
    select: (group) => {
      const disabled = this.disabled || (group?.form.isDisabled ?? false);
      return {
        pressed: group?.isPressed(this.value) ?? false,
        disabled,
        tabStop: group === undefined || group.tabStop() === this.buttonEl,
        orientation: group?.orientation ?? "horizontal",
      };
    },
  });

  componentDidRender(): void {
    super.componentDidRender();
    const { buttonEl } = this;
    if (buttonEl === undefined) {
      return;
    }
    const { disabled } = this.contextPart.selected;
    this.contextPart.register([this.value, buttonEl, disabled], (group) =>
      group.inputs.add(this.value, this.host, buttonEl),
    );
  }

  /** Moves focus to the internal toggle button. */
  @Method()
  async focusControl(options?: FocusOptions): Promise<void> {
    await focusElement(this.host, () => this.buttonEl, options);
  }

  private readonly handleClick = (): void => {
    this.contextPart.context?.toggle(this.value);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.contextPart.context?.handleKeyDown(event, this.value);
  };

  render(): VNode {
    const { pressed, disabled, tabStop, orientation } = this.contextPart.selected;
    return (
      <Host class={styles.host}>
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- The label is slotted. */}
        <button
          ref={(el) => {
            this.buttonEl = el ?? undefined;
          }}
          part="toggle"
          type="button"
          class={styles.button}
          data-orientation={orientation}
          aria-pressed={pressed ? "true" : "false"}
          disabled={disabled}
          tabIndex={tabStop ? 0 : -1}
          onClick={this.handleClick}
          onKeyDown={this.handleKeyDown}
        >
          <slot />
        </button>
      </Host>
    );
  }
}
