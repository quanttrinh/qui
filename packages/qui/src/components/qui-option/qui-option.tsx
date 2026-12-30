import type { VNode } from "@stencil/core";

import { Component, Element, h, Host, Prop } from "@stencil/core";

import { css } from "#styled-system/css";

const styles = {
  host: css({ display: "none" }),
};

/** A data-only option for `qui-select` and `qui-combobox`. */
@Component({
  tag: "qui-option",
  encapsulation: { type: "shadow" },
})
export class QuiOption {
  @Element() host!: HTMLQuiOptionElement;

  /** The submitted value. */
  @Prop({ reflect: true }) value!: string;
  /** Disables the option. */
  @Prop({ reflect: true }) disabled = false;
  /** Plain text for search and the selected value. Defaults to the slotted text. */
  @Prop({ reflect: true }) label?: string;
  /** Extra text matched by the combobox filter, e.g. synonyms or aliases. */
  @Prop({ reflect: true }) keywords?: string;

  render(): VNode {
    return (
      <Host class={styles.host}>
        <slot />
      </Host>
    );
  }
}
