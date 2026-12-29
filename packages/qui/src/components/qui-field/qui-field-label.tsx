import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";

import { ContextPartController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { fieldContext } from "../shared/helpers/field";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { fieldStyles } from "./styles";

const styles = {
  host: css({ display: "block" }),
};

const INTERACTIVE_DESCENDANT =
  'a[href], button, input, select, textarea, summary, [contenteditable="true"], [role="button"], [tabindex]:not([tabindex="-1"])';

/**
 * The label part of a `qui-field`.
 *
 * @slot - Label content.
 */
@Component({
  tag: "qui-field-label",
  encapsulation: { type: "shadow" },
})
export class QuiFieldLabel extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiFieldLabelElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: fieldContext,
    setup: (field) => field.registerPart("label", this.host),
    select: (field) => field?.state.disabled ?? false,
  });

  private readonly handleClick = (event: MouseEvent): void => {
    const field = this.contextPart.context;
    if (!field || field.state.disabled) {
      return;
    }

    const { currentTarget } = event;
    const path = event.composedPath();
    const labelIndex = currentTarget === null ? -1 : path.indexOf(currentTarget);
    const labelContent = labelIndex === -1 ? path : path.slice(0, labelIndex);
    if (
      labelContent.some(
        (node) => node instanceof HTMLElement && node.matches(INTERACTIVE_DESCENDANT),
      )
    ) {
      return;
    }

    field.activateControl();
  };

  render(): VNode {
    return (
      <Host class={styles.host}>
        {/* A label is interactive even though it has no widget role. Slot text is resolved at runtime. */}
        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/label-has-associated-control */}
        <label
          data-disabled={dataAttr(this.contextPart.selected)}
          class={fieldStyles.label}
          part="label"
          onClick={this.handleClick}
        >
          <slot />
        </label>
      </Host>
    );
  }
}
