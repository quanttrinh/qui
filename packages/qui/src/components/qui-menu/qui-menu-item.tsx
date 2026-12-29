import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { focusRingInset } from "../shared/styles";
import { menuContext } from "./context";

const styles = {
  host: css({ display: "block", flexShrink: 0 }),
  item: css({
    display: "flex",
    alignItems: "center",
    gap: "2.5",
    w: "full",
    minH: "9",
    px: "2.5",
    borderWidth: "0",
    rounded: "control",
    bgColor: "transparent",
    color: `var(--qui-menu-item-color, ${token("colors.onSurface")})`,
    font: "inherit",
    fontSize: "sm",
    textAlign: "start",
    cursor: "pointer",
    // The pointer moves focus, so only one item lights up.
    "&:focus": {
      bgColor: `var(--qui-menu-item-active-color, ${token("colors.surfaceContainerHighest")})`,
      outlineStyle: "none",
    },
    "&:focus-visible": focusRingInset,
    "&[data-destructive]": { color: "error" },
    "&:disabled": { opacity: 0.45, cursor: "not-allowed" },
    "@media (pointer: coarse)": { minH: "11" },
  }),
  suffix: css({ ms: "auto", fontSize: "caption", color: "onSurfaceVariant" }),
};

let count = 0;

/** An action in a `qui-menu`. Listen for its `click`. */
@Component({
  tag: "qui-menu-item",
  encapsulation: { type: "shadow" },
})
export class QuiMenuItem extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiMenuItemElement;

  /** Disables the action. */
  @Prop() disabled = false;
  /** Marks an action that deletes or cannot be undone. */
  @Prop() destructive = false;

  private readonly key = String((count += 1));
  private itemEl?: HTMLButtonElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: menuContext,
    subscribe: false,
  });

  componentDidRender(): void {
    super.componentDidRender();
    const { itemEl } = this;
    if (itemEl !== undefined) {
      this.contextPart.register([itemEl], (menu) => menu.items.add(this.key, this.host, itemEl));
    }
  }

  /** Closes before the app's own handler runs, so a dialog it opens can return focus to the trigger. */
  private readonly handleClick = (): void => {
    this.contextPart.context?.close();
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "mouse" && !this.disabled && !this.host.matches(":focus-within")) {
      this.itemEl?.focus({ preventScroll: true });
    }
  };

  render(): VNode {
    return (
      <Host class={styles.host}>
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- The label is slotted. */}
        <button
          ref={(el) => {
            this.itemEl = el;
          }}
          type="button"
          role="menuitem"
          tabIndex={-1}
          disabled={this.disabled}
          data-destructive={dataAttr(this.destructive)}
          class={styles.item}
          part="item"
          onClick={this.handleClick}
          onPointerMove={this.handlePointerMove}
        >
          <slot name="prefix" />
          <slot />
          <span class={styles.suffix} part="suffix">
            <slot name="suffix" />
          </span>
        </button>
      </Host>
    );
  }
}
