import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { tabsContext } from "./context";

const styles = {
  host: css({ display: "block" }),
  list: css({
    pos: "relative",
    display: "flex",
    flexShrink: 0,
    borderBlockEndWidth: "1px",
    borderColor: `var(--qui-tabs-list-border-color, ${token("colors.outlineVariant")})`,
    "&[aria-orientation=vertical]": {
      flexDir: "column",
      borderBlockEndWidth: "0",
      borderEndWidth: "1px",
    },
  }),
};

/**
 * The list container for `qui-tab-trigger` elements.
 *
 * @slot - Tab triggers.
 */
@Component({
  tag: "qui-tab-list",
  encapsulation: { type: "shadow" },
})
export class QuiTabList extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiTabListElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: tabsContext,
    select: (tabs) => tabs?.props.orientation ?? "horizontal",
  });

  render(): VNode {
    return (
      <Host class={styles.host}>
        {/* Roving tabindex puts focus on the tabs, not the tablist (APG tabs pattern). */}
        <div
          role="tablist"
          aria-orientation={this.contextPart.selected}
          class={styles.list}
          part="list"
        >
          <slot />
        </div>
      </Host>
    );
  }
}
