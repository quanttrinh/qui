import type { VNode } from "@stencil/core";

import { Mixin, Component, Element, h, Host } from "@stencil/core";

import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { tabsContext } from "./context";
import { glide } from "./glide";

const styles = {
  host: css({ display: "block" }),
  list: css({
    pos: "relative",
    isolation: "isolate",
    display: "flex",
    flexShrink: 0,
    rounded: "panel",
    bgColor: `var(--qui-tabs-list-color, ${token("colors.surfaceContainer")})`,
    // Clips the plate to the panel and scrolls tabs that do not fit.
    overflowX: "auto",
    overflowY: "hidden",
    scrollbarWidth: "none",
    "&[aria-orientation=vertical]": { flexDir: "column" },
    "& ::slotted([data-selected])": { anchorName: "--qui-selected-tab" },
    // Without anchors there is no plate, so the tab has the color itself.
    "@supports not (anchor-name: --tab)": {
      "& ::slotted([data-selected])": {
        bgColor: `var(--qui-tabs-indicator-color, ${token("colors.primary")})`,
        rounded: "plate",
      },
    },
  }),
  // The colored plate behind the selected tab.
  plate: css({
    "@supports not (anchor-name: --tab)": { display: "none" },
    pos: "absolute",
    zIndex: "-1",
    positionAnchor: "--qui-selected-tab",
    insetBlockStart: "anchor(start)",
    insetBlockEnd: "anchor(end)",
    insetInlineStart: "anchor(start)",
    insetInlineEnd: "anchor(end)",
    // Invisible until forced colors replace the fill and show it.
    borderWidth: "2px",
    borderColor: "transparent",
    bgColor: `var(--qui-tabs-indicator-color, ${token("colors.primary")})`,
    rounded: "plate",
    transitionProperty: "border-radius",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
    // Corners that touch the end of the panel match it.
    "&[data-orientation=horizontal][data-first]": { roundedStart: "panel" },
    "&[data-orientation=horizontal][data-last]": { roundedEnd: "panel" },
    "&[data-orientation=vertical][data-first]": { roundedTop: "panel" },
    "&[data-orientation=vertical][data-last]": { roundedBottom: "panel" },
  }),
};

@Component({
  tag: "qui-tab-list",
  encapsulation: { type: "shadow" },
})
export class QuiTabList extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiTabListElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: tabsContext,
    select: (tabs) => ({
      hasSelection: tabs?.value !== undefined,
      orientation: tabs?.props.orientation ?? "horizontal",
      tab: tabs?.value === undefined ? undefined : tabs.triggers.get(tabs.value)?.host,
    }),
  });

  private plateEl?: HTMLElement;
  private previousTab?: HTMLElement;

  componentDidRender(): void {
    super.componentDidRender();
    const { tab } = this.contextPart.selected;
    const { plateEl, previousTab } = this;
    this.previousTab = tab;
    if (plateEl && tab && previousTab && tab !== previousTab) {
      glide(plateEl, previousTab, tab);
    }
  }

  render(): VNode {
    const { hasSelection, orientation, tab } = this.contextPart.selected;

    return (
      <Host class={styles.host}>
        {/* Roving tabindex puts focus on the tabs, not the tablist (APG tabs pattern). */}
        <div role="tablist" aria-orientation={orientation} class={styles.list} part="list">
          {hasSelection ? (
            <span
              ref={(el) => {
                this.plateEl = el;
              }}
              class={styles.plate}
              part="indicator"
              data-orientation={orientation}
              data-first={dataAttr(tab?.previousElementSibling === null)}
              data-last={dataAttr(tab?.nextElementSibling === null)}
            />
          ) : undefined}
          <slot />
        </div>
      </Host>
    );
  }
}
