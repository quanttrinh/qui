import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css, cx } from "#styled-system/css";

import { ContextPartController } from "../shared/controllers";
import { type FieldApi, fieldContext } from "../shared/helpers/field";
import { ControllerHostMixin } from "../shared/mixins";
import { fieldStyles } from "./styles";

const styles = {
  host: css({ display: "block" }),
};

/** Helper text for a `qui-field`, which also describes the control. */
@Component({
  tag: "qui-field-helper-text",
  encapsulation: { type: "shadow" },
})
export class QuiFieldHelperText extends Mixin(ControllerHostMixin) {
  @Element() host!: HTMLQuiFieldHelperTextElement;

  protected readonly contextPart = new ContextPartController<FieldApi>(this, {
    context: fieldContext,
    setup: (field) => field.registerPart("helper-text", this.host),
    subscribe: false,
  });

  render(): VNode {
    return (
      <Host class={cx(styles.host, fieldStyles.helperText)} part="helper-text">
        <slot />
      </Host>
    );
  }
}
