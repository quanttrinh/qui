import type { VNode } from "@stencil/core";

import { Mixin, Build, Component, Element, h, Host, Prop, State } from "@stencil/core";

import { css, cx } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ContextPartController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { hasFocusInside } from "../shared/helpers/dom/focus";
import { followAnchor } from "../shared/helpers/dom/follow-anchor";
import { ExpandMoreIcon } from "../shared/helpers/icons";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { focusRingInset } from "../shared/styles";
import { anchored } from "../shared/styles/anchored";
import { floatingRows } from "../shared/styles/floating-rows";
import { navContext } from "./context";
import { CURRENT, currentRow, navLinks, navRow } from "./styles";

const styles = {
  host: css({ display: "block" }),
  summary: css({
    ...navRow,
    justifyContent: "space-between",
    w: "full",
    borderWidth: "0",
    bgColor: "transparent",
    font: "inherit",
    fontSize: "sm",
    listStyle: "none",
    color: `var(--qui-nav-link-color, ${token("colors.onSurfaceVariant")})`,
    "&:hover": {
      bgColor: `var(--qui-nav-hover-color, ${token("colors.surfaceContainerHighest")})`,
    },
    "&:focus-visible": focusRingInset,
    "&::-webkit-details-marker": { display: "none" },
    // The current link is out of sight, so its group stands in for it.
    "[data-current]:not([open]) > &": currentRow,
  }),
  label: css({ display: "flex", alignItems: "center", gap: "2" }),
  indicator: css({
    display: "flex",
    fontSize: "md",
    transitionProperty: "transform",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
    "[open] > summary > &, button:has(+ :popover-open) > &": { transform: "rotate(180deg)" },
  }),
  links: css({
    display: "flex",
    flexDir: "column",
    gap: "2px",
    paddingBlockStart: "2px",
    ps: "3",
  }),
  panel: css({
    ...floatingRows,
    // The row does not wrap its text, but the panel does.
    whiteSpace: "normal",
    bgColor: `var(--qui-nav-panel-color, ${token("colors.surfaceContainer")})`,
    borderColor: `var(--qui-nav-panel-border-color, ${token("colors.outlineVariant")})`,
  }),
};

/** Links under a name: a section in a vertical `qui-nav`, and a floating panel in a horizontal one. */
@Component({
  tag: "qui-nav-group",
  encapsulation: { type: "shadow" },
})
export class QuiNavGroup extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiNavGroupElement;

  /** Opens a section at first. A section with the current link always starts open. */
  @Prop() defaultOpen = false;

  @State() private hasCurrent = false;

  private startsOpen = false;
  private wasPanel = false;
  private observer?: MutationObserver;
  private buttonEl?: HTMLButtonElement;
  private panelEl?: HTMLElement;

  protected readonly contextPart = new ContextPartController(this, {
    context: navContext,
    select: (nav) =>
      (nav?.orientation() ?? "vertical") === "horizontal" && !nav?.isOverflowed(this.host),
  });

  connectedCallback(): void {
    super.connectedCallback();
    this.syncCurrent();
    if (Build.isBrowser) {
      // Chromium does not support `:host(:has())`.
      this.observer = new MutationObserver(this.syncCurrent);
      this.observer.observe(this.host, {
        attributeFilter: ["aria-current"],
        childList: true,
        subtree: true,
      });
    }
  }

  componentWillLoad(): void | Promise<void> {
    const base = super.componentWillLoad();
    this.syncCurrent();
    this.startsOpen = this.defaultOpen || this.hasCurrent;
    this.wasPanel = this.isPanel;
    return base;
  }

  componentWillRender(): void {
    super.componentWillRender();
    const { isPanel } = this;
    // Open the section when a panel group carrying the current link moves into overflow.
    if (this.wasPanel && !isPanel) {
      this.startsOpen = this.defaultOpen || this.hasCurrent;
    }
    this.wasPanel = isPanel;
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer?.disconnect();
  }

  private readonly syncCurrent = (): void => {
    this.hasCurrent = this.host.querySelector(CURRENT) !== null;
  };

  /** A group inside a panel or overflow popover is a section, so panels never open from panels. */
  private get isPanel(): boolean {
    const { host } = this;
    return this.contextPart.selected && !host.parentElement?.closest(host.localName);
  }

  private readonly handleBeforeToggle = (event: Pick<ToggleEvent, "newState">): void => {
    const { buttonEl, panelEl } = this;
    if (event.newState === "open" && panelEl !== undefined) {
      // The panel is open by the next frame, and not drawn yet.
      requestAnimationFrame(() => {
        followAnchor(panelEl, buttonEl);
      });
    }
    // The browser does not return focus from slotted content. A click elsewhere has already moved it.
    if (event.newState === "closed" && hasFocusInside(this.host)) {
      this.buttonEl?.focus({ preventScroll: true });
    }
  };

  /** Apps that change pages without a reload keep the panel, so a followed link closes it. */
  private readonly handlePanelClick = (event: MouseEvent): void => {
    const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey;
    if (!opensElsewhere && event.composedPath().some((el) => el instanceof HTMLAnchorElement)) {
      this.panelEl?.hidePopover();
    }
  };

  private readonly handleFocusOut = (event: FocusEvent): void => {
    const { relatedTarget } = event;
    if (relatedTarget instanceof Node && !this.host.contains(relatedTarget)) {
      this.panelEl?.hidePopover();
    }
  };

  private renderLabel(): VNode[] {
    return [
      <span class={styles.label}>
        <slot name="label" />
      </span>,
      <span aria-hidden="true" class={styles.indicator} part="indicator">
        <ExpandMoreIcon />
      </span>,
    ];
  }

  private renderPanel(): VNode {
    return (
      <div key="panel" part="group" data-current={dataAttr(this.hasCurrent)}>
        <button
          ref={(el) => {
            this.buttonEl = el;
          }}
          type="button"
          popoverTarget="panel"
          class={styles.summary}
          part="summary"
        >
          {this.renderLabel()}
        </button>
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- It only reacts to the links inside. */}
        <div
          ref={(el) => {
            this.panelEl = el;
          }}
          id="panel"
          popover="auto"
          class={cx(anchored, navLinks, styles.panel)}
          part="links"
          onBeforeToggle={this.handleBeforeToggle}
          onClick={this.handlePanelClick}
        >
          <slot />
        </div>
      </div>
    );
  }

  private renderSection(): VNode {
    return (
      <details
        key="section"
        open={this.startsOpen}
        part="group"
        data-current={dataAttr(this.hasCurrent)}
      >
        <summary class={styles.summary} part="summary">
          {this.renderLabel()}
        </summary>
        <div class={cx(navLinks, styles.links)} part="links">
          <slot />
        </div>
      </details>
    );
  }

  render(): VNode {
    const { isPanel } = this;
    return (
      <Host class={styles.host} onFocusout={isPanel ? this.handleFocusOut : undefined}>
        {isPanel ? this.renderPanel() : this.renderSection()}
      </Host>
    );
  }
}
