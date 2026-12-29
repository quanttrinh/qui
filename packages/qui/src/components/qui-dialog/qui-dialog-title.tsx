import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { dialogContext } from "./context";

const styles = {
  host: css({ display: "block" }),
  title: css({
    fontSize: "title",
    fontWeight: "medium",
    lineHeight: "snug",
    color: `var(--qui-dialog-title-color, ${token("colors.onSurface")})`,
  }),
};

/**
 * The dialog title. Wires the dialog's accessible name automatically.
 *
 * @slot - Title text.
 */
@Component({
  tag: "qui-dialog-title",
  encapsulation: { type: "shadow" },
})
export class QuiDialogTitle extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiDialogTitleElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: dialogContext,
    setup: (dialog) => dialog.parts.register("title", this.host),
    subscribe: false,
  });

  render(): VNode {
    return (
      <Host class={styles.host}>
        <h2 class={styles.title} part="title">
          <slot />
        </h2>
      </Host>
    );
  }
}
