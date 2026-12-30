import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop } from "@stencil/core";

import { css, cva } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { SystemStyleObject } from "../../../styled-system/types";

import { ShadowStylesMixin } from "../shared/mixins";
import { focusRing, pressable } from "../shared/styles";

export type ButtonVariant = "filled" | "tonal" | "elevated" | "outlined" | "text" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

/** Filled styles go neutral when disabled; outlined and text buttons only fade their label. */
const disabledFill: SystemStyleObject = {
  "&:disabled, &[aria-disabled=true]": {
    bgColor: "color-mix(in srgb, {colors.onSurface} 9%, transparent)",
  },
};

const button = cva({
  base: {
    ...pressable,
    pos: "relative",
    isolation: "isolate",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    borderWidth: "0",
    fontSize: "sm",
    fontWeight: "medium",
    whiteSpace: "nowrap",
    cursor: "pointer",
    userSelect: "none",
    overflow: "hidden",
    "&::before": {
      content: '""',
      pos: "absolute",
      inset: "0",
      zIndex: "-1",
      bgColor: "var(--qui-button-state-layer-color, currentColor)",
      opacity: 0,
      pointerEvents: "none",
      transitionProperty: "opacity",
      transitionDuration: "state",
    },
    "&:hover:not(:disabled):not([aria-disabled=true])::before": { opacity: 0.08 },
    "&:active:not(:disabled):not([aria-disabled=true])::before": { opacity: 0.14 },
    _focusVisible: {
      ...focusRing,
      ringColor: `var(--qui-button-focus-ring-color, ${token("colors.primary")})`,
    },
    "&:disabled, &[aria-disabled=true]": {
      cursor: "not-allowed",
      color: "color-mix(in srgb, {colors.onSurface} 45%, transparent)",
    },
  },
  variants: {
    size: {
      sm: { "--pressable-height": "sizes.8", h: "8", px: "3", gap: "1.5" },
      md: { "--pressable-height": "sizes.10", h: "10", px: "4", gap: "2" },
      lg: { "--pressable-height": "sizes.12", h: "12", px: "5.5", gap: "2.5" },
    },
    variant: {
      filled: {
        ...disabledFill,
        bgColor: `var(--qui-button-container-color, ${token("colors.primary")})`,
        color: `var(--qui-button-label-color, ${token("colors.onPrimary")})`,
      },
      tonal: {
        ...disabledFill,
        bgColor: `var(--qui-button-container-color, ${token("colors.primaryContainer")})`,
        color: `var(--qui-button-label-color, ${token("colors.onPrimaryContainer")})`,
      },
      elevated: {
        ...disabledFill,
        bgColor: `var(--qui-button-container-color, ${token("colors.surfaceContainerHighest")})`,
        color: `var(--qui-button-label-color, ${token("colors.onSurface")})`,
      },
      outlined: {
        bgColor: "var(--qui-button-container-color, transparent)",
        color: `var(--qui-button-label-color, ${token("colors.onSurface")})`,
        borderWidth: "1px",
        borderColor: `var(--qui-button-outline-color, ${token("colors.outline")})`,
      },
      text: {
        bgColor: "var(--qui-button-container-color, transparent)",
        color: `var(--qui-button-label-color, ${token("colors.primary")})`,
      },
      destructive: {
        ...disabledFill,
        bgColor: `var(--qui-button-container-color, ${token("colors.error")})`,
        color: `var(--qui-button-label-color, ${token("colors.onError")})`,
      },
    },
    iconOnly: { true: { px: "0" } },
  },
  compoundVariants: [
    { iconOnly: true, size: "sm", css: { w: "8" } },
    { iconOnly: true, size: "md", css: { w: "10" } },
    { iconOnly: true, size: "lg", css: { w: "12" } },
  ],
});

const styles = {
  host: css({ display: "inline-block" }),
  // Anchors do not inherit the host font or drop the default underline.
  linkFont: css({ fontFamily: "inherit" }),
  linkDecoration: css({ textDecoration: "none" }),
};

@Component({
  tag: "qui-button",
  encapsulation: { type: "shadow" },
})
export class QuiButton extends Mixin(ShadowStylesMixin) {
  @Element() host!: HTMLQuiButtonElement;

  /** The visual style. */
  @Prop() variant: ButtonVariant = "filled";
  /** The control size. */
  @Prop() size: ButtonSize = "md";
  /** Renders a square button sized for a single icon. */
  @Prop() iconOnly = false;
  /** Accessible name, primarily for icon-only buttons. */
  @Prop() accessibleLabel?: string;
  /** Disables the control. */
  @Prop() disabled = false;
  /** When provided, renders an anchor instead of a button. */
  @Prop() href?: string;
  /** Anchor target. */
  @Prop() target?: string;
  /** Anchor relationship. */
  @Prop() rel?: string;
  /** Anchor download hint. */
  @Prop() download?: string;
  /** Native button type. */
  @Prop() type: "button" | "submit" | "reset" = "button";
  /** Associates the button with a form by id; takes precedence over an ancestor form. */
  @Prop() form?: string;
  /** What the button opens, as in `aria-haspopup`. */
  @Prop() haspopup?: "menu" | "dialog" | "listbox" | "true";
  /** Whether what the button controls is open, as in `aria-expanded`. */
  @Prop() expanded?: "true" | "false";

  private formOwner(): HTMLFormElement | null {
    if (this.form !== undefined) {
      if (this.form.length === 0) {
        return null;
      }

      const root = this.host.getRootNode();

      if (!(root instanceof Document || root instanceof ShadowRoot)) {
        return null;
      }

      const owner = root.querySelector(`#${CSS.escape(this.form)}`);

      return owner instanceof HTMLFormElement ? owner : null;
    }

    return this.host.closest("form");
  }

  private readonly handleNativeClick = (event: MouseEvent): void => {
    // Wait for light-DOM click handlers so their preventDefault() can cancel the implicit submit/reset.
    queueMicrotask(() => {
      const { type } = this;

      if (event.defaultPrevented || (type !== "submit" && type !== "reset")) {
        return;
      }

      const form = this.formOwner();

      if (form === null) {
        return;
      }

      if (type === "submit") {
        form.requestSubmit();
      } else {
        form.reset();
      }
    });
  };

  private get buttonClass(): string {
    return button({ size: this.size, variant: this.variant, iconOnly: this.iconOnly });
  }

  render(): VNode {
    return (
      <Host class={styles.host}>
        {this.href ? (
          <a
            part="button"
            class={`${this.buttonClass} ${styles.linkFont} ${styles.linkDecoration}`}
            href={this.disabled ? undefined : this.href}
            target={this.target}
            rel={this.rel}
            download={this.download}
            tabIndex={this.disabled ? -1 : undefined}
            aria-label={this.accessibleLabel === "" ? undefined : this.accessibleLabel}
            aria-disabled={this.disabled ? "true" : undefined}
            onClick={(event) => {
              if (this.disabled) {
                event.preventDefault();
              }
            }}
          >
            <slot />
          </a>
        ) : (
          <button
            part="button"
            class={this.buttonClass}
            type={this.type}
            disabled={this.disabled}
            aria-label={this.accessibleLabel === "" ? undefined : this.accessibleLabel}
            aria-haspopup={this.haspopup}
            aria-expanded={this.expanded}
            onClick={this.handleNativeClick}
          >
            <slot />
          </button>
        )}
      </Host>
    );
  }
}
