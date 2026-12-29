import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { TriggerRegistration } from "../shared/helpers/roving-focus";
import type { AccordionItemContext } from "./accordion-context";

import { ContextPartController } from "../shared/controllers";
import { setAriaControls, setAriaLabelledBy } from "../shared/helpers/aria/aria";
import { dataAttr } from "../shared/helpers/aria/attr";
import { RegistrationReconciler } from "../shared/helpers/registration-reconciler";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { accordionItemContext } from "./accordion-context";

const styles = {
  host: css({ display: "block" }),
  content: css({
    display: "grid",
    gridTemplateRows: "0fr",
    opacity: 0,
    color: `var(--qui-accordion-content-text-color, ${token("colors.onSurfaceVariant")})`,
    transition: "grid-template-rows 200ms ease, opacity 200ms ease",
    "&[data-state=open]": {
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
    px: "4",
    py: "3",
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
  private ariaContentEl?: HTMLElement;
  private ariaTrigger?: TriggerRegistration;
  private readonly registration = new RegistrationReconciler();

  protected readonly contextPart = new ContextPartController(this, {
    context: accordionItemContext,
    // Keep in sync with render() and the post-render sync.
    select: (item) => [
      item.isExpanded(item.item().value),
      item.isFocused(item.item().value),
      item.isItemDisabled(),
      item.orientation(),
      item.textDirection(),
      item.contentId(item.item().value),
      item.triggerId(item.item().value),
      item.triggers.get(item.item().value),
    ],
  });

  private get item(): AccordionItemContext | undefined {
    return this.contextPart.context;
  }

  componentDidRender(): void {
    this.syncRegistration();
    this.syncAria();
  }

  disconnectedCallback(): void {
    this.registration.clear();
    super.disconnectedCallback();
  }

  private syncRegistration(): void {
    const item = this.contextPart.context;
    if (item === undefined) {
      return;
    }
    const { value } = item.item();
    this.registration.reconcile([item, value], () => item.contents.register(value, this.host));
  }

  private syncAria(): void {
    const { item } = this;
    const { contentEl } = this;
    if (!item || !contentEl) {
      return;
    }
    const trigger = item.triggers.get(item.item().value);
    if (this.ariaContentEl === contentEl && this.ariaTrigger === trigger) {
      return;
    }
    this.ariaContentEl = contentEl;
    this.ariaTrigger = trigger;
    setAriaLabelledBy(contentEl, trigger === undefined ? [] : [trigger.host]);
    if (trigger !== undefined) {
      // Set the reverse relationship so a late trigger registration is reflected too.
      setAriaControls(trigger.trigger, [this.host]);
    }
  }

  render(): VNode {
    const item = this.contextPart.context;
    const value = item?.item().value ?? "";
    const expanded = item?.isExpanded(value) ?? false;
    const focused = item?.isFocused(value) ?? false;
    const disabled = item?.isItemDisabled() ?? false;

    return (
      <Host id={item?.contentId(value)} class={styles.host}>
        <section
          ref={(el) => {
            this.contentEl = el;
          }}
          aria-labelledby={item?.triggerId(value)}
          data-scope="accordion"
          data-part="item-content"
          data-state={expanded ? "open" : "closed"}
          data-disabled={dataAttr(disabled)}
          data-focus={dataAttr(focused)}
          data-orientation={item?.orientation() ?? "vertical"}
          dir={item?.textDirection()}
          class={styles.content}
          part="content"
          inert={expanded ? undefined : true}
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
