import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";

import { consumeOnce } from "../shared/context";
import { ShadowStylesMixin } from "../shared/mixins";
import { dialogButtonBase } from "../shared/styles";
import { dialogContext } from "./context";

const styles = {
  host: css({ display: "inline-block" }),
  button: css({ ...dialogButtonBase }),
};

/** A button that closes the surrounding `qui-dialog`. */
@Component({
  tag: "qui-dialog-close",
  encapsulation: { type: "shadow" },
})
export class QuiDialogClose extends Mixin(ShadowStylesMixin) {
  @Element() host!: HTMLQuiDialogCloseElement;

  render(): VNode {
    return (
      <Host class={styles.host}>
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- The label is slotted. */}
        <button
          class={styles.button}
          part="close"
          type="button"
          onClick={() => {
            consumeOnce(this.host, dialogContext)?.request(false);
          }}
        >
          <slot />
        </button>
      </Host>
    );
  }
}
