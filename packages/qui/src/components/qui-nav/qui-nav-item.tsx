import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";

import { ShadowStylesMixin } from "../shared/mixins";
import { navLinks } from "./styles";

const styles = {
  host: css({ ...navLinks, display: "block" }),
};

/** Styles the link inside it. Needed only when other elements wrap the link in a `qui-nav`. */
@Component({
  tag: "qui-nav-item",
  encapsulation: { type: "shadow" },
})
export class QuiNavItem extends Mixin(ShadowStylesMixin) {
  @Element() host!: HTMLQuiNavItemElement;

  render(): VNode {
    return (
      <Host>
        <div class={styles.host}>
          <slot />
        </div>
      </Host>
    );
  }
}
