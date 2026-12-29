import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host, Prop } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { setAriaControls } from "../shared/helpers/aria/aria";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { focusRingInset } from "../shared/styles";
import { tabsContext } from "./context";

const styles = {
  host: css({ display: "contents" }),
  trigger: css({
    pos: "relative",
    isolation: "isolate",
    display: "flex",
    flex: "1",
    alignItems: "center",
    justifyContent: "center",
    px: "4",
    color: `var(--qui-tabs-label-color, ${token("colors.onSurfaceVariant")})`,
    textStyle: "sm",
    fontWeight: "medium",
    whiteSpace: "nowrap",
    cursor: "pointer",
    borderWidth: "0",
    bgColor: "transparent",
    transition: "color 150ms",
    "&::before": {
      content: '""',
      pos: "absolute",
      inset: "0",
      zIndex: "-1",
      bgColor: "currentColor",
      opacity: 0,
      pointerEvents: "none",
      transition: "opacity 150ms",
    },
    "&:hover:not(:disabled)::before": { opacity: 0.08 },
    "&:focus-visible::before": { opacity: 0.1 },
    "&:active:not(:disabled)::before": { opacity: 0.1 },
    "&:hover:not([aria-selected=true])": {
      color: `var(--qui-tabs-label-hover-color, ${token("colors.onSurface")})`,
    },
    "&[aria-selected=true]": {
      color: `var(--qui-tabs-label-selected-color, ${token("colors.primary")})`,
    },
    "&[data-variant=secondary][aria-selected=true]": {
      color: `var(--qui-tabs-label-selected-color, ${token("colors.onSurface")})`,
    },
    "&:focus-visible": {
      ...focusRingInset,
      ringColor: `var(--qui-tabs-focus-ring-color, ${token("colors.primary")})`,
    },
    "&:disabled": { cursor: "not-allowed", opacity: 0.38 },
    "&[data-orientation=vertical]": {
      flex: "none",
      justifyContent: "flex-start",
      w: "full",
    },
  }),
  tabContent: css({
    pos: "relative",
    display: "inline-flex",
    flexDir: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "1",
    minH: "12",
    py: "2",
    "[data-variant=secondary] > &": { flexDir: "row", gap: "2" },
    "[data-orientation=vertical] > &": { w: "full", justifyContent: "flex-start" },
  }),
  indicator: css({
    pos: "absolute",
    bgColor: `var(--qui-tabs-indicator-color, ${token("colors.primary")})`,
    opacity: 0,
    transform: "scaleX(0.5)",
    transition: "opacity 150ms, transform 200ms cubic-bezier(0.2, 0, 0, 1)",
    "[aria-selected=true] &": { opacity: 1, transform: "scaleX(1)" },
    insetBlockEnd: "0",
    insetX: "0.5",
    h: "3px",
    roundedStartStart: "3px",
    roundedStartEnd: "3px",
    "[data-orientation=horizontal][data-variant=secondary] &": {
      insetX: "0",
      h: "0.5",
      roundedStartStart: "0",
      roundedStartEnd: "0",
    },
    "[data-orientation=vertical] &": {
      insetY: "0.5",
      start: "0",
      end: "auto",
      w: "3px",
      h: "auto",
      rounded: "3px 0 0 3px",
    },
    "[data-orientation=vertical][data-variant=secondary] &": {
      insetY: "0",
      w: "0.5",
      rounded: "0",
    },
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
      variant: tabs?.props.variant ?? "primary",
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
    const { orientation, selected, tabStop, variant } = this.contextPart.selected;
    const indicator = <span class={styles.indicator} part="indicator" />;

    return (
      <Host class={styles.host}>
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
          data-variant={variant}
          class={styles.trigger}
          part="trigger"
          onClick={this.handleClick}
          onKeyDown={this.handleKeyDown}
        >
          <span class={styles.tabContent}>
            <slot />
            {variant === "primary" ? indicator : undefined}
          </span>
          {variant === "secondary" ? indicator : undefined}
        </button>
      </Host>
    );
  }
}
