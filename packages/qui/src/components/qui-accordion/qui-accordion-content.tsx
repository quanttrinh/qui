import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { setAriaLabelledBy } from "../shared/helpers/aria/aria";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { accordionItemContext } from "./accordion-context";

const styles = {
  host: css({ display: "block" }),
  content: css({
    display: "grid",
    gridTemplateRows: "0fr",
    opacity: 0,
    color: `var(--qui-accordion-content-text-color, ${token("colors.onSurfaceVariant")})`,
    transitionProperty: "grid-template-rows, opacity",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
    "&:not([inert])": {
      gridTemplateRows: "1fr",
      opacity: 1,
    },
  }),
  body: css({
    overflow: "hidden",
    minH: "0",
    // Skips layout/paint for collapsed or off-screen bodies. The intrinsic size
    // Reuses the last rendered height to keep the placeholder stable.
    contentVisibility: "auto",
    containIntrinsicSize: "auto 100px",
  }),
  padding: css({
    px: "3.5",
    paddingBlockEnd: "3.5",
    fontSize: "sm",
  }),
};

/**
 * The collapsible content for a `qui-accordion-item`.
 *
 * @slot - Accordion body content.
 */
@Component({
  tag: "qui-accordion-content",
  encapsulation: { type: "shadow" },
  // Hide slotted content until the element is defined; SSR hosts carry `.hydrated`.
  globalStyle: "qui-accordion-content:not(:defined):not(.hydrated) { display: none !important; }",
})
export class QuiAccordionContent extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiAccordionContentElement;

  private contentEl?: HTMLElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: accordionItemContext,
    select: (item) => ({
      expanded: item?.isExpanded() ?? false,
      value: item?.value(),
      trigger: item?.accordion.triggers.get(item.value())?.host,
    }),
  });

  componentDidRender(): void {
    super.componentDidRender();
    const { trigger, value } = this.contextPart.selected;
    this.contextPart.register([value], (item) =>
      item.accordion.contents.register(item.value(), this.host),
    );
    if (this.contentEl !== undefined) {
      setAriaLabelledBy(this.contentEl, trigger === undefined ? [] : [trigger]);
    }
  }

  render(): VNode {
    return (
      <Host class={styles.host}>
        <section
          ref={(el) => {
            this.contentEl = el;
          }}
          class={styles.content}
          part="content"
          inert={!this.contextPart.selected.expanded}
        >
          <div class={styles.body}>
            <div class={styles.padding}>
              <slot />
            </div>
          </div>
        </section>
      </Host>
    );
  }
}
