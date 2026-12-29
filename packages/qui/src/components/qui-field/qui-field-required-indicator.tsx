import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css, cx } from "#styled-system/css";

import { ContextPartController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { fieldContext } from "../shared/helpers/field";
import { ControllerHostMixin } from "../shared/mixins";
import { requiredIndicatorStyle } from "../shared/styles";

const styles = {
  host: css({ display: "inline" }),
};

/**
 * Required marker for a `qui-field`.
 *
 * @slot - Custom marker content. Defaults to `*`.
 */
@Component({
  tag: "qui-field-required-indicator",
  encapsulation: { type: "shadow" },
})
export class QuiFieldRequiredIndicator extends Mixin(ControllerHostMixin) {
  @Element() host!: HTMLQuiFieldRequiredIndicatorElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: fieldContext,
    select: (field) => field?.state.required ?? false,
  });
  private readonly defaultMarker = "*";

  render(): VNode {
    return (
      <Host
        aria-hidden="true"
        data-required={dataAttr(this.contextPart.selected)}
        class={cx(styles.host, requiredIndicatorStyle)}
        part="required-indicator"
      >
        <slot>{this.defaultMarker}</slot>
      </Host>
    );
  }
}
