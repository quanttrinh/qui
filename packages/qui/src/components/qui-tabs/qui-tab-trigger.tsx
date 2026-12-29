import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { setAriaControls } from "../shared/helpers/aria/aria";
import { dataAttr } from "../shared/helpers/aria/attr";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { focusRingInset } from "../shared/styles";
import { tabsContext } from "./context";

const styles = {
  host: css({
    display: "flex",
    flex: "1 1 0",
    minW: "max-content",
    "&[data-orientation=vertical]": { flex: "none" },
  }),
  trigger: css({
    pos: "relative",
    display: "flex",
    flex: "1",
    alignItems: "center",
    justifyContent: "center",
    gap: "2",
    minH: "42px",
    px: "4",
    color: `var(--qui-tabs-label-color, ${token("colors.onSurface")})`,
    textStyle: "sm",
    fontWeight: "medium",
    whiteSpace: "nowrap",
    cursor: "pointer",
    borderWidth: "0",
    bgColor: "transparent",
    rounded: "panel",
    // The old label changes at once; the new one waits for the plate.
    transitionProperty: "color",
    transitionDuration: "calc({durations.state} * 0.1)",
    "&::before": {
      content: '""',
      pos: "absolute",
      inset: "1",
      zIndex: "-1",
      rounded: "control",
      bgColor: "currentColor",
      opacity: 0,
      pointerEvents: "none",
      transitionProperty: "opacity",
      transitionDuration: "state",
    },
    "&:hover:not(:disabled, [aria-selected=true])": {
      color: `var(--qui-tabs-label-hover-color, ${token("colors.onSurface")})`,
      _before: { opacity: 0.08 },
    },
    "&[aria-selected=true]": {
      color: `var(--qui-tabs-label-selected-color, ${token("colors.onPrimary")})`,
      transitionDelay: "calc({durations.state} * 0.34)",
    },
    "&:focus-visible": {
      ...focusRingInset,
      ringColor: `var(--qui-tabs-focus-ring-color, currentColor)`,
      ringOffset: "-4px",
    },
    "&:disabled": { cursor: "not-allowed", opacity: 0.45 },
    "&[data-orientation=vertical]": { justifyContent: "flex-start" },
  }),
};

/**
 * A single tab trigger. Must be inside `qui-tab-list`.
 *
 * @slot - Tab label or icon.
 */
@Component({
  tag: "qui-tab-trigger",
  encapsulation: { type: "shadow" },
})
export class QuiTabTrigger extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiTabTriggerElement;

  /** The value linking this trigger to its panel. */
  @Prop() value!: string;
  /** Disables the tab. */
  @Prop() disabled = false;

  private triggerEl?: HTMLButtonElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: tabsContext,
    select: (tabs) => ({
      selected: tabs?.isSelected(this.value) ?? false,
      tabStop: tabs?.triggers.tabStop(tabs.value)?.value === this.value,
      orientation: tabs?.props.orientation ?? "horizontal",
      panel: tabs?.panels.get(this.value),
    }),
  });

  componentDidRender(): void {
    super.componentDidRender();
    const { triggerEl } = this;
    if (triggerEl === undefined) {
      return;
    }
    this.contextPart.register([this.value, triggerEl, this.disabled], (tabs) =>
      tabs.triggers.add(this.value, this.host, triggerEl),
    );
    const { panel } = this.contextPart.selected;
    setAriaControls(triggerEl, panel === undefined ? [] : [panel]);
  }

  private readonly handleClick = (): void => {
    this.contextPart.context?.select(this.value);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.contextPart.context?.handleKeyDown(event, this.value);
  };

  render(): VNode {
    const { orientation, selected, tabStop } = this.contextPart.selected;

    return (
      <Host class={styles.host} data-selected={dataAttr(selected)} data-orientation={orientation}>
        {/* The label is slotted, which the rule cannot see. */}
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label */}
        <button
          ref={(el) => {
            this.triggerEl = el;
          }}
          type="button"
          role="tab"
          disabled={this.disabled}
          aria-selected={selected ? "true" : "false"}
          tabIndex={tabStop ? 0 : -1}
          data-orientation={orientation}
          class={styles.trigger}
          part="trigger"
          onClick={this.handleClick}
          onKeyDown={this.handleKeyDown}
        >
          <slot />
        </button>
      </Host>
    );
  }
}
