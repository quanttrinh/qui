import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop, Watch } from "@stencil/core";

import type { FieldApi } from "../shared/helpers/field";

import { ContextProviderController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { createFieldApi, fieldContext } from "../shared/helpers/field";
import { ContextProviderMixin, ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { fieldStyles } from "./styles";

/**
 * Groups a control with its label, helper text, and error text.
 *
 * Descendant controls read the field state through a DOM context instead of
 * duplicating it.
 *
 * @slot - Field label, control, helper text, and error text.
 */
@Component({
  tag: "qui-field",
  encapsulation: { type: "shadow" },
})
export class QuiField extends Mixin(ShadowStylesMixin, ControllerHostMixin, ContextProviderMixin) {
  @Element() host!: HTMLQuiFieldElement;

  /** Marks the field invalid. */
  @Prop() invalid = false;
  /** Disables the field and its controls. */
  @Prop() disabled = false;
  /** Makes the field and its controls read-only. */
  @Prop() readOnly = false;
  /** Marks the field required. */
  @Prop() required = false;

  private readonly field: FieldApi = createFieldApi(this, () => {
    this.provider.notify();
  });
  private readonly provider = new ContextProviderController(this, fieldContext, () => this.field);

  protected onRequestUpdate(): void {
    this.provider.notify();
  }

  // Every prop read by the root template must be listed here.
  @Watch("disabled")
  renderRoot(): void {
    this.requestUpdate();
  }

  @Watch("invalid")
  @Watch("readOnly")
  @Watch("required")
  syncContext(): void {
    this.provider.notify();
  }

  render(): VNode {
    return (
      <Host class={fieldStyles.host}>
        <div class={fieldStyles.root} part="root" data-disabled={dataAttr(this.disabled)}>
          <slot />
        </div>
      </Host>
    );
  }
}
