import type { EventEmitter, VNode } from "@stencil/core";

import { Mixin, Component, Element, Event, h, Host, Prop, Watch } from "@stencil/core";

import { css } from "#styled-system/css";

import type { TabsVariant } from "./controller";

import { ContextProviderController } from "../shared/controllers";
import { ContextProviderMixin, ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { tabsContext } from "./context";
import { TabsController } from "./controller";

const styles = {
  host: css({ display: "block" }),
  root: css({
    display: "flex",
    flexDir: "column",
    w: "full",
    color: "onSurface",
    "&[data-orientation=vertical]": {
      flexDir: "row",
      alignItems: "flex-start",
    },
  }),
};

/** Emitted whenever the selected tab changes. */
export interface TabsValueChangeDetails {
  value: string | undefined;
}

/**
 * MD3 tabs. Compose with `qui-tab-list`, `qui-tab-trigger`, and `qui-tab-panel`.
 *
 * @slot - Tab list and panels.
 */
@Component({
  tag: "qui-tabs",
  encapsulation: { type: "shadow" },
})
export class QuiTabs extends Mixin(ShadowStylesMixin, ControllerHostMixin, ContextProviderMixin) {
  @Element() host!: HTMLQuiTabsElement;

  /** The controlled selected tab value. */
  @Prop() value?: string;
  /** The initial selected tab value. */
  @Prop() defaultValue?: string;
  /** The tab layout. */
  @Prop() orientation: "horizontal" | "vertical" = "horizontal";
  /** Whether focus activates a tab or Enter/Space is required. */
  @Prop() activationMode: "manual" | "automatic" = "automatic";
  /** Whether keyboard navigation wraps. */
  @Prop() loopFocus?: boolean;
  /** Whether clicking the active tab clears the selection. */
  @Prop() deselectable = false;
  /** The MD3 tab style. */
  @Prop() variant: TabsVariant = "primary";

  /** Emitted whenever the selected tab changes. */
  @Event({ eventName: "valuechange" }) valueChange!: EventEmitter<TabsValueChangeDetails>;

  private readonly controller = new TabsController(this, (value) => {
    this.valueChange.emit({ value });
  });
  private readonly provider = new ContextProviderController(
    this,
    tabsContext,
    () => this.controller,
  );

  protected onRequestUpdate(): void {
    this.provider.notify();
  }

  // Every prop read by the root template must be listed here.
  @Watch("orientation")
  renderRoot(): void {
    this.requestUpdate();
  }

  @Watch("value")
  @Watch("variant")
  syncContext(): void {
    this.provider.notify();
  }

  render(): VNode {
    return (
      <Host class={styles.host}>
        <div data-orientation={this.orientation} class={styles.root} part="root">
          <slot />
        </div>
      </Host>
    );
  }
}
