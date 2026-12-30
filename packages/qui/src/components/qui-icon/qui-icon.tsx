import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop } from "@stencil/core";

import { css } from "#styled-system/css";

import { ShadowStylesMixin } from "../shared/mixins";
import { renderIconSvg } from "./render-icon";

const styles = {
  host: css({ display: "contents" }),
  root: css({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    w: "1em",
    h: "1em",
    lineHeight: "none",
    color: "currentColor",
    verticalAlign: "middle",
  }),
  svg: css({
    display: "block",
    w: "full",
    h: "full",
  }),
};

/** An inline SVG icon that inherits `font-size` and `color`. */
@Component({
  tag: "qui-icon",
  encapsulation: { type: "shadow" },
})
export class QuiIcon extends Mixin(ShadowStylesMixin) {
  @Element() host!: HTMLQuiIconElement;

  /** The SVG path data (`d` attribute). Required. */
  @Prop() path!: string;
  /** The SVG viewBox. */
  @Prop() viewBox = "0 0 24 24";
  /** Accessible name. Omit for a decorative icon. */
  @Prop() accessibleLabel?: string;

  render(): VNode {
    const labelled = Boolean(this.accessibleLabel);
    return (
      <Host class={styles.host} aria-hidden={labelled ? undefined : "true"}>
        <span
          class={styles.root}
          part="icon"
          role={labelled ? "img" : undefined}
          aria-label={labelled ? this.accessibleLabel : undefined}
        >
          {renderIconSvg({ path: this.path, viewBox: this.viewBox, class: styles.svg })}
        </span>
      </Host>
    );
  }
}
