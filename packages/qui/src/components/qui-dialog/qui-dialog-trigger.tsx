import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop } from "@stencil/core";

import { css } from "#styled-system/css";

import { ContextPartController } from "../shared/controllers";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { dialogButtonBase } from "../shared/styles";
import { dialogContext } from "./context";

const styles = {
  host: css({ display: "inline-block" }),
  button: css({
    ...dialogButtonBase,
    "&:disabled": { opacity: 0.45, cursor: "not-allowed" },
  }),
};

/**
 * Opens a `qui-dialog`. Place it in the dialog's `trigger` slot.
 *
 * @slot - Trigger label.
 */
@Component({
  tag: "qui-dialog-trigger",
  encapsulation: { type: "shadow" },
})
export class QuiDialogTrigger extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiDialogTriggerElement;

  /** Disables the trigger. */
  @Prop() disabled = false;

  protected readonly contextPart = new ContextPartController(this, {
    context: dialogContext,
    select: (dialog) => dialog?.isOpen() ?? false,
  });

  render(): VNode {
    return (
      <Host class={styles.host}>
        {/* The label is provided by the slotted button content. */}
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label */}
        <button
          class={styles.button}
          part="trigger"
          type="button"
          disabled={this.disabled}
          aria-haspopup="dialog"
          aria-expanded={this.contextPart.selected ? "true" : "false"}
          onClick={() => {
            this.contextPart.context?.request(true);
          }}
        >
          <slot />
        </button>
      </Host>
    );
  }
}
