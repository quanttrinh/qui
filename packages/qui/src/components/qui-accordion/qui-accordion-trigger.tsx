import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { setAriaControls } from "../shared/helpers/aria/aria";
import { ExpandMoreIcon } from "../shared/helpers/icons";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { focusRingInset } from "../shared/styles";
import { accordionItemContext } from "./accordion-context";

const styles = {
  host: css({ display: "block" }),
  heading: css({ m: "0" }),
  trigger: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    w: "full",
    px: "3.5",
    py: "3",
    borderWidth: "0",
    bgColor: "transparent",
    rounded: "panel",
    textStyle: "sm",
    fontWeight: "medium",
    color: `var(--qui-accordion-trigger-color, ${token("colors.onSurface")})`,
    textAlign: "start",
    cursor: "pointer",
    // Positioned against the item, so an open item lights up whole, content included.
    "&::before": {
      content: '""',
      pos: "absolute",
      inset: "0",
      zIndex: "-1",
      bgColor: `var(--qui-accordion-trigger-hover-color, ${token("colors.surfaceContainerHighest")})`,
      opacity: 0,
      pointerEvents: "none",
      transitionProperty: "opacity",
      transitionDuration: "state",
    },
    "&:hover:not(:disabled)": { _before: { opacity: 1 } },
    "&:focus-visible": {
      ...focusRingInset,
      ringOffset: "-4px",
      ringColor: `var(--qui-accordion-focus-ring-color, ${token("colors.primary")})`,
    },
    "&:disabled": { cursor: "not-allowed" },
  }),
  indicator: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    w: "6",
    h: "6",
    color: `var(--qui-accordion-indicator-color, ${token("colors.onSurfaceVariant")})`,
    fontSize: "md",
    transitionProperty: "transform",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
    "[aria-expanded=true] > &": { transform: "rotate(180deg)" },
  }),
};

/** Only the page knows its outline. An invalid level is the default one. */
function headingTag(level: number | undefined): string {
  return level !== undefined && [1, 2, 3, 4, 5, 6].includes(level) ? `h${String(level)}` : "h3";
}

@Component({
  tag: "qui-accordion-trigger",
  encapsulation: { type: "shadow" },
})
export class QuiAccordionTrigger extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiAccordionTriggerElement;

  private triggerEl?: HTMLButtonElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: accordionItemContext,
    select: (item) => ({
      expanded: item?.isExpanded() ?? false,
      disabled: item?.isDisabled() ?? false,
      value: item?.value(),
      heading: headingTag(item?.accordion.props.headingLevel),
      content: item?.accordion.contents.get(item.value()),
    }),
  });

  componentDidRender(): void {
    super.componentDidRender();
    const { triggerEl } = this;
    if (triggerEl === undefined) {
      return;
    }
    const { content, value } = this.contextPart.selected;
    this.contextPart.register([value, triggerEl], (item) =>
      item.accordion.triggers.add(item.value(), this.host, triggerEl),
    );
    setAriaControls(triggerEl, content === undefined ? [] : [content]);
  }

  private readonly handleClick = (): void => {
    const item = this.contextPart.context;
    item?.accordion.toggle(item.value());
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const item = this.contextPart.context;
    item?.accordion.handleKeyDown(event, item.value());
  };

  render(): VNode {
    const { disabled, expanded, heading: Heading } = this.contextPart.selected;

    return (
      <Host class={styles.host}>
        <Heading class={styles.heading}>
          <button
            ref={(el) => {
              this.triggerEl = el;
            }}
            type="button"
            aria-expanded={expanded ? "true" : "false"}
            disabled={disabled}
            class={styles.trigger}
            part="trigger"
            onClick={this.handleClick}
            onKeyDown={this.handleKeyDown}
          >
            <slot />
            <span aria-hidden="true" class={styles.indicator} part="indicator">
              <ExpandMoreIcon />
            </span>
          </button>
        </Heading>
      </Host>
    );
  }
}
