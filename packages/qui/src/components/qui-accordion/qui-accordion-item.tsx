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
    // Contains and clips the hover fill of the trigger.
    pos: "relative",
    isolation: "isolate",
    overflow: "hidden",
    rounded: "seam",
    bgColor: `var(--qui-accordion-container-color, ${token("colors.surfaceContainer")})`,
    transitionProperty: "border-radius, margin",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
    // An open item rounds off and pushes its neighbors away.
    "&[data-expanded]": { rounded: "itemOpen" },
    ":host(:first-child) &": { "&:not([data-expanded])": { roundedTop: "panel" } },
    ":host(:last-child) &": { "&:not([data-expanded])": { roundedBottom: "panel" } },
    ":host(:not(:first-child)) &": { "&[data-expanded]": { marginBlockStart: "3px" } },
    ":host(:not(:last-child)) &": { "&[data-expanded]": { marginBlockEnd: "3px" } },
    "&[data-disabled]": { opacity: 0.45, cursor: "not-allowed" },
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
    select: (accordion) => ({
      disabled: this.disabled || (accordion?.props.disabled ?? false),
      expanded: accordion?.isExpanded(this.value) ?? false,
    }),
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
      isDisabled: () => this.contextPart.selected.disabled,
    };
  }

  render(): VNode {
    const { disabled, expanded } = this.contextPart.selected;

    return (
      <Host class={styles.host}>
        <div
          data-disabled={dataAttr(disabled)}
          data-expanded={dataAttr(expanded)}
          class={styles.item}
          part="item"
        >
          <slot />
        </div>
      </Host>
    );
  }
}
