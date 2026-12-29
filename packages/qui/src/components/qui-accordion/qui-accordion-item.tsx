import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop, Watch } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { ContextProviderHandle } from "../shared/context";
import type { AccordionItemContext } from "./accordion-context";
import type { AccordionController } from "./controller";

import { provideContext } from "../shared/context";
import { ContextPartController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { accordionContext, accordionItemContext } from "./accordion-context";

const styles = {
  host: css({ display: "block" }),
  item: css({
    borderBlockEndWidth: "1px",
    borderColor: `var(--qui-accordion-border-color, ${token("colors.outlineVariant")})`,
    "&:last-child": { borderBlockEndWidth: "0" },
    "&[data-disabled]": { opacity: 0.38, cursor: "not-allowed" },
  }),
};

/**
 * A single accordion item.
 *
 * @slot - An accordion trigger and content.
 */
@Component({
  tag: "qui-accordion-item",
  encapsulation: { type: "shadow" },
})
export class QuiAccordionItem extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiAccordionItemElement;

  /** The value that identifies this item. */
  @Prop() value!: string;
  /** Disables this item. */
  @Prop() disabled = false;

  private itemProvider?: ContextProviderHandle<AccordionItemContext>;

  protected readonly contextPart = new ContextPartController(this, {
    context: accordionContext,
    select: (accordion) => this.disabled || (accordion?.props.disabled ?? false),
    setup: (accordion): (() => void) => {
      this.itemProvider = provideContext(
        this.host,
        accordionItemContext,
        this.itemContext(accordion),
      );
      return () => {
        this.itemProvider?.clear();
        this.itemProvider = undefined;
      };
    },
    // Item state derives from the root, so forward root changes to item subscribers.
    onNotify: (): void => {
      this.itemProvider?.notify();
    },
  });

  @Watch("disabled")
  @Watch("value")
  notifyItem(): void {
    this.itemProvider?.notify();
  }

  private itemContext(accordion: AccordionController): AccordionItemContext {
    return {
      accordion,
      value: () => this.value,
      isExpanded: () => accordion.isExpanded(this.value),
      isDisabled: () => this.contextPart.selected,
    };
  }

  render(): VNode {
    return (
      <Host class={styles.host}>
        <div data-disabled={dataAttr(this.contextPart.selected)} class={styles.item} part="item">
          <slot />
        </div>
      </Host>
    );
  }
}
