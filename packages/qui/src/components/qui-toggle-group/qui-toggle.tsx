import type { VNode } from "@stencil/core";

import { Component, Element, h, Host, Method, Mixin, Prop } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { focusElement } from "../shared/helpers/dom/focus";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { focusRingInset } from "../shared/styles";
import { toggleGroupContext } from "./context";

const RADIUS = "calc(var(--qui-toggle-height, 40px) / 2)";

const styles = {
  host: css({ display: "inline-flex" }),
  button: css({
    pos: "relative",
    isolation: "isolate",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "2",
    h: "10",
    px: "4",
    borderWidth: "0",
    bgColor: `var(--qui-toggle-container-color, ${token("colors.surfaceContainer")})`,
    color: `var(--qui-toggle-label-color, ${token("colors.onSurface")})`,
    font: "inherit",
    fontSize: "sm",
    fontWeight: "medium",
    whiteSpace: "nowrap",
    cursor: "pointer",
    userSelect: "none",
    overflow: "hidden",
    borderStartStartRadius: "var(--qui-toggle-ss, 3px)",
    borderStartEndRadius: "var(--qui-toggle-se, 3px)",
    borderEndStartRadius: "var(--qui-toggle-es, 3px)",
    borderEndEndRadius: "var(--qui-toggle-ee, 3px)",
    transitionProperty: "border-radius, background-color, color",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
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
    "&:disabled": { cursor: "not-allowed", opacity: 0.45 },
    "&[aria-pressed=true]": {
      bgColor: `var(--qui-toggle-pressed-container-color, ${token("colors.primary")})`,
      color: `var(--qui-toggle-pressed-label-color, ${token("colors.onPrimary")})`,
      borderStartStartRadius: RADIUS,
      borderStartEndRadius: RADIUS,
      borderEndStartRadius: RADIUS,
      borderEndEndRadius: RADIUS,
      "&:focus-visible": {
        ringColor: `var(--qui-toggle-pressed-focus-ring-color, ${token("colors.onPrimary")})`,
      },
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
    const { pressed, disabled, tabStop } = this.contextPart.selected;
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
