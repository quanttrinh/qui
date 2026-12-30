import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop, Watch } from "@stencil/core";

import { css } from "#styled-system/css";

import { ContextProviderController } from "../shared/controllers";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { navContext } from "./context";
import { navLinks } from "./styles";

const styles = {
  host: css({ display: "block", minW: "0" }),
  nav: css({
    ...navLinks,
    display: "flex",
    flexDir: "column",
    gap: "2px",
    "& ::slotted(*)": { flexShrink: 0 },
    "&[data-orientation=horizontal]": {
      flexDir: "row",
      alignItems: "center",
      // Room for the focus rings of other components, which scrolling would clip.
      m: "-1",
      p: "1",
      overflowX: "auto",
      scrollbarWidth: "none",
      whiteSpace: "nowrap",
    },
  }),
};

/** Links between pages. Mark the current one with `aria-current="page"`. */
@Component({
  tag: "qui-nav",
  encapsulation: { type: "shadow" },
})
export class QuiNav extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiNavElement;

  /** Accessible name, which tells several navigations on a page apart. */
  @Prop() accessibleLabel?: string;
  /** Lays the links out in a column, or in a row that scrolls. */
  @Prop() orientation: "vertical" | "horizontal" = "vertical";

  protected readonly provider = new ContextProviderController(this, navContext, () => ({
    orientation: () => this.orientation,
  }));

  @Watch("orientation")
  syncGroups(): void {
    this.provider.notify();
  }

  render(): VNode {
    return (
      <Host class={styles.host}>
        <nav
          aria-label={this.accessibleLabel === "" ? undefined : this.accessibleLabel}
          data-orientation={this.orientation}
          class={styles.nav}
          part="nav"
        >
          <slot />
        </nav>
      </Host>
    );
  }
}
