import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";

import { ShadowStylesMixin } from "../shared/mixins";

const styles = {
  host: css({ display: "block" }),
  actions: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "2",
    paddingBlockStart: "2",
  }),
};

/**
 * A right-aligned row of dialog actions.
 *
 * @slot - Action buttons.
 */
@Component({
  tag: "qui-dialog-actions",
  encapsulation: { type: "shadow" },
})
export class QuiDialogActions extends Mixin(ShadowStylesMixin) {
  @Element() host!: HTMLQuiDialogActionsElement;

  render(): VNode {
    return (
      <Host class={styles.host}>
        <div class={styles.actions} part="actions">
          <slot />
        </div>
      </Host>
    );
  }
}
