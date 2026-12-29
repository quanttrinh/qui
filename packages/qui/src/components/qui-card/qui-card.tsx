import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ShadowStylesMixin } from "../shared/mixins";

export type CardVariant = "elevated" | "filled" | "outlined";

const styles = {
  host: css({ display: "block" }),
  root: css({
    display: "flex",
    flexDir: "column",
    gap: "3",
    p: "4",
    rounded: "card",
    "&[data-variant=elevated]": {
      bgColor: `var(--qui-card-container-color, ${token("colors.surfaceContainer")})`,
      shadow: "raised",
    },
    "&[data-variant=filled]": {
      bgColor: `var(--qui-card-container-color, ${token("colors.surfaceContainerHighest")})`,
    },
    "&[data-variant=outlined]": {
      bgColor: `var(--qui-card-container-color, transparent)`,
      borderWidth: "1px",
      borderColor: `var(--qui-card-border-color, ${token("colors.outline")})`,
    },
  }),
  title: css({
    textStyle: "md",
    fontWeight: "medium",
    color: "onSurface",
    "&:empty": { display: "none" },
  }),
  description: css({
    fontSize: "sm",
    color: "onSurfaceVariant",
    "&:empty": { display: "none" },
  }),
  content: css({
    fontSize: "sm",
    color: "onSurfaceVariant",
  }),
  actions: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "2",
    "&:empty": { display: "none" },
  }),
};

/**
 * Card container.
 *
 * @slot title - Optional card title.
 * @slot description - Optional supporting text.
 * @slot actions - Optional action row.
 * @slot - Default card content.
 */
@Component({
  tag: "qui-card",
  encapsulation: { type: "shadow" },
})
export class QuiCard extends Mixin(ShadowStylesMixin) {
  @Element() host!: HTMLQuiCardElement;

  /** The visual style. */
  @Prop() variant: CardVariant = "elevated";

  render(): VNode {
    return (
      <Host class={styles.host}>
        <div part="root" data-variant={this.variant} class={styles.root}>
          <div part="title" class={styles.title}>
            <slot name="title" />
          </div>
          <div part="description" class={styles.description}>
            <slot name="description" />
          </div>
          <div part="content" class={styles.content}>
            <slot />
          </div>
          <div part="actions" class={styles.actions}>
            <slot name="actions" />
          </div>
        </div>
      </Host>
    );
  }
}
