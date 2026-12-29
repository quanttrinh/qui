import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css, cx } from "#styled-system/css";

import { ContextPartController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { fieldContext } from "../shared/helpers/field";
import { ControllerHostMixin } from "../shared/mixins";
import { fieldStyles } from "./styles";

const styles = {
  host: css({ display: "block" }),
};

/**
 * Error text for a `qui-field`. Only visible while the field is invalid.
 *
 * @slot - Error text content.
 */
@Component({
  tag: "qui-field-error-text",
  encapsulation: { type: "shadow" },
})
export class QuiFieldErrorText extends Mixin(ControllerHostMixin) {
  @Element() host!: HTMLQuiFieldErrorTextElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: fieldContext,
    setup: (field) => field.registerPart("error-text", this.host),
    select: (field) => field?.state.invalid ?? false,
  });

  render(): VNode {
    return (
      <Host
        data-invalid={dataAttr(this.contextPart.selected)}
        aria-live="polite"
        class={cx(styles.host, fieldStyles.errorText)}
        part="error-text"
      >
        <slot />
      </Host>
    );
  }
}
