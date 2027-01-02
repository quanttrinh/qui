import type { EventEmitter, VNode } from "@stencil/core";

import { Mixin, Component, Element, Event, h, Host, Method, Prop } from "@stencil/core";

import { css, cx } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type {
  OverflowMode,
  OverflowOrientation,
  OverflowState,
} from "../shared/controllers/overflow-controller";
import type { PopoverPlacement } from "../shared/styles/anchored";

import { OverflowController } from "../shared/controllers/overflow-controller";
import { dataAttr } from "../shared/helpers/aria/attr";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { anchored } from "../shared/styles/anchored";
import { floatingRows } from "../shared/styles/floating-rows";

const styles = {
  host: css({ display: "flex", flexDir: "column", minW: "0", minH: "0" }),
  root: css({
    display: "flex",
    alignItems: "center",
    gap: "var(--qui-overflow-gap, 8px)",
    flex: "1 1 auto",
    minW: "0",
    minH: "0",
    "&[data-orientation=vertical]": {
      flexDir: "column",
      alignItems: "stretch",
    },
  }),
  list: css({
    display: "flex",
    alignItems: "center",
    gap: "var(--qui-overflow-gap, 8px)",
    minW: "0",
    minH: "0",
    flex: "0 1 auto",
    overflowX: "auto",
    scrollbarWidth: "none",
    "&[hidden]": { display: "none" },
    "& ::slotted(*)": { flexShrink: 0 },
    // A page's CSS reset wins over `::slotted()` unless a rule is `!important`.
    "& ::slotted(hr)": {
      flexShrink: 0,
      w: "1px!",
      h: "5!",
      mx: "1!",
      my: "0!",
      borderWidth: "0!",
      bgColor: "outlineVariant",
    },
    "[data-orientation=vertical] > &": {
      flexDir: "column",
      alignItems: "stretch",
      overflowX: "visible",
      overflowY: "auto",
      "& ::slotted(hr)": {
        w: "auto!",
        h: "1px!",
        mx: "0!",
        my: "1!",
      },
    },
    // Once measured, nothing clips focus rings around visible items.
    "[data-measured] > &": { overflow: "visible" },
  }),
  trigger: css({
    display: "inline-flex",
    flexShrink: 0,
    "&[hidden]": { display: "none" },
    "[data-orientation=vertical] > &": { justifyContent: "center" },
  }),
  popover: css({
    ...floatingRows,
    alignItems: "stretch",
    gap: "var(--qui-overflow-popover-gap, 4px)",
    p: "2",
    bgColor: `var(--qui-overflow-surface-color, ${token("colors.surfaceContainer")})`,
    borderColor: `var(--qui-overflow-border-color, ${token("colors.outlineVariant")})`,
    "& ::slotted(*)": { flexShrink: 0 },
    "& ::slotted(hr)": {
      flexShrink: 0,
      w: "auto!",
      h: "1px!",
      mx: "0!",
      my: "1!",
      borderWidth: "0!",
      bgColor: "outlineVariant",
    },
  }),
};

/** Lays out arbitrary controls and overflows trailing ones into a disclosure popover when space runs out. */
@Component({
  tag: "qui-overflow",
  encapsulation: { type: "shadow" },
})
export class QuiOverflow extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiOverflowElement;

  /** Direction of the inline list. */
  @Prop() orientation: OverflowOrientation = "horizontal";
  /** Whether overflowing keeps as many items inline as fit, or moves all items into the popover. */
  @Prop() collapse: OverflowMode = "partial";
  /** Preferred side and alignment of the overflow popover. Defaults to `bottom-end`, or `end-end` when vertical. */
  @Prop() placement?: PopoverPlacement;

  /** Emitted when the overflow state or count changes. */
  @Event({ eventName: "overflowchange", bubbles: false }) overflowChange!: EventEmitter<{
    overflow: OverflowState;
    count: number;
  }>;
  /** Emitted after the overflow popover opens or closes. */
  @Event({ eventName: "openchange", bubbles: false }) openChange!: EventEmitter<{
    open: boolean;
  }>;

  private rootEl?: HTMLElement;
  private listEl?: HTMLElement;
  private triggerWrapperEl?: HTMLElement;
  private triggerSlotEl?: HTMLSlotElement;
  private popoverEl?: HTMLElement;

  protected readonly overflow = new OverflowController(this, {
    enabled: () => true,
    orientation: () => this.orientation,
    mode: () => this.collapse,
    elements: () => ({
      container: this.rootEl,
      list: this.listEl,
      triggerWrapper: this.triggerWrapperEl,
      triggerSlot: this.triggerSlotEl,
      popover: this.popoverEl,
    }),
    onOverflowChange: (details) => {
      this.overflowChange.emit(details);
    },
    onOpenChange: (details) => {
      this.openChange.emit(details);
    },
  });

  /** Opens the overflow popover when items are overflowing. */
  @Method()
  async show(): Promise<void> {
    await Promise.resolve();
    this.overflow.open();
  }

  /** Closes the overflow popover. */
  @Method()
  async close(): Promise<void> {
    await Promise.resolve();
    this.overflow.close();
  }

  private get resolvedPlacement(): PopoverPlacement {
    return this.placement ?? (this.orientation === "vertical" ? "end-end" : "bottom-end");
  }

  render(): VNode {
    const { measured, state } = this.overflow;
    return (
      <Host class={styles.host} onFocusout={this.overflow.handleFocusOut}>
        <div
          ref={(el) => {
            this.rootEl = el;
          }}
          data-orientation={this.orientation}
          data-measured={dataAttr(measured)}
          class={styles.root}
          part="root"
        >
          <div
            ref={(el) => {
              this.listEl = el;
            }}
            hidden={state === "all"}
            class={styles.list}
            part="list"
          >
            <slot />
          </div>
          {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- The slotted control is the interactive element. */}
          <span
            ref={(el) => {
              this.triggerWrapperEl = el;
            }}
            hidden={state === "none"}
            class={styles.trigger}
            onPointerDown={this.overflow.handleTriggerPress}
            onClick={this.overflow.handleTriggerClick}
          >
            <slot
              name="trigger"
              ref={(el) => {
                this.triggerSlotEl = el;
              }}
              onSlotchange={this.overflow.handleSlotChange}
            />
          </span>
          {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- It only reacts to followed links inside. */}
          <div
            ref={(el) => {
              this.popoverEl = el;
            }}
            popover="auto"
            data-placement={this.resolvedPlacement}
            class={cx(anchored, styles.popover)}
            part="popover"
            onClick={this.overflow.handlePopoverClick}
            onBeforeToggle={this.overflow.handleBeforeToggle}
            onToggle={this.overflow.handleToggle}
          >
            <slot name="overflow" />
          </div>
        </div>
      </Host>
    );
  }
}
