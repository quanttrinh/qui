import type { EventEmitter, VNode } from "@stencil/core";

import { Mixin, Component, Element, Event, h, Host, Prop, Watch } from "@stencil/core";

import { css } from "#styled-system/css";

import { ContextProviderController } from "../shared/controllers";
import { ContextProviderMixin, ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { accordionContext } from "./accordion-context";
import { AccordionController } from "./controller";

const styles = {
  host: css({ display: "block" }),
  root: css({ display: "flex", flexDir: "column", gap: "2px", w: "full" }),
};

/** Emitted whenever the expanded values change. */
export interface AccordionValueChangeDetails {
  value: string[];
}

/**
 * Accordion. Compose with `qui-accordion-item`, `qui-accordion-trigger`, and
 * `qui-accordion-content`.
 *
 * @slot - Accordion items.
 */
@Component({
  tag: "qui-accordion",
  encapsulation: { type: "shadow" },
})
export class QuiAccordion extends Mixin(
  ShadowStylesMixin,
  ControllerHostMixin,
  ContextProviderMixin,
) {
  @Element() host!: HTMLQuiAccordionElement;

  /** Whether multiple items may be expanded at once. */
  @Prop() multiple = false;
  /** Whether an expanded item may be collapsed. */
  @Prop() collapsible = false;
  /** The controlled expanded values. Property-only. */
  @Prop({ attribute: null }) value?: string[];
  /** The initial expanded values. Property-only. */
  @Prop({ attribute: null }) defaultValue?: string[];
  /** Disables every item. */
  @Prop() disabled = false;
  /** Which arrow keys move between triggers. */
  @Prop() orientation: "horizontal" | "vertical" = "vertical";

  /** Emitted whenever the expanded values change. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<AccordionValueChangeDetails>;

  private readonly controller = new AccordionController(this, (value) => {
    this.valueChange.emit({ value });
  });
  private readonly provider = new ContextProviderController(
    this,
    accordionContext,
    () => this.controller,
  );

  protected onRequestUpdate(): void {
    this.provider.notify();
  }

  @Watch("value")
  @Watch("disabled")
  syncContext(): void {
    this.provider.notify();
  }

  render(): VNode {
    return (
      <Host class={styles.host}>
        <div class={styles.root} part="root">
          <slot />
        </div>
      </Host>
    );
  }
}
