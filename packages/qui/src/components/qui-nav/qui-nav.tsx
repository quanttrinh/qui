import type { EventEmitter, VNode } from "@stencil/core";

import {
  Mixin,
  Build,
  Component,
  Element,
  Event,
  h,
  Host,
  Method,
  Prop,
  Watch,
} from "@stencil/core";

import { css, cx } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { OverflowController, OverflowState } from "../shared/controllers/overflow-controller";
import type { PopoverPlacement } from "../shared/styles/anchored";

import { ContextProviderController } from "../shared/controllers";
import { dataAttr } from "../shared/helpers/aria/attr";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { anchored } from "../shared/styles/anchored";
import { floatingRows } from "../shared/styles/floating-rows";
import { navContext } from "./context";
import { navLinks } from "./styles";

const styles = {
  host: css({ display: "block", minW: "0" }),
  nav: css({
    display: "flex",
    flexDir: "column",
    gap: "2px",
    "& ::slotted(*)": { flexShrink: 0 },
    "&[data-orientation=horizontal]": {
      flexDir: "row",
      alignItems: "center",
      // Room for the focus rings of other components, which scrolling would clip.
      m: "-1",
      p: "1",
      overflowX: "auto",
      scrollbarWidth: "none",
      whiteSpace: "nowrap",
    },
  }),
  overflowNav: css({
    display: "flex",
    flexDir: "row",
    alignItems: "center",
    gap: "2px",
    minW: "0",
    whiteSpace: "nowrap",
  }),
  overflowList: css({
    display: "flex",
    flexDir: "row",
    alignItems: "center",
    gap: "2px",
    flex: "0 1 auto",
    minW: "0",
    // Room for focus rings while unmeasured and scrolling before JS runs.
    m: "-1",
    p: "1",
    overflowX: "auto",
    scrollbarWidth: "none",
    "&[hidden]": { display: "none" },
    "& ::slotted(*)": { flexShrink: 0 },
    "[data-measured] > &": { m: "0", p: "0", overflow: "visible" },
  }),
  trigger: css({
    display: "inline-flex",
    flexShrink: 0,
    "&[hidden]": { display: "none" },
  }),
  popover: css({
    ...floatingRows,
    // The row does not wrap its text, but the panel does.
    whiteSpace: "normal",
    bgColor: `var(--qui-nav-panel-color, ${token("colors.surfaceContainer")})`,
    borderColor: `var(--qui-nav-panel-border-color, ${token("colors.outlineVariant")})`,
  }),
};

/** Links between pages. Mark the current one with `aria-current="page"`. */
@Component({
  tag: "qui-nav",
  encapsulation: { type: "shadow" },
})
export class QuiNav extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiNavElement;

  /** Accessible name, which tells several navigations on a page apart. */
  @Prop() accessibleLabel?: string;
  /** Lays the links out in a column, or in a row that scrolls or overflows. */
  @Prop() orientation: "vertical" | "horizontal" = "vertical";
  /** How a horizontal nav handles space running out: scroll, partial overflow, or collapse all into a popover. */
  @Prop() overflow: "scroll" | "partial" | "all" = "scroll";
  /** Preferred side and alignment of the overflow popover. */
  @Prop() placement: PopoverPlacement = "bottom-end";

  /** Emitted when the overflow state or count changes. */
  @Event({ eventName: "overflowchange", bubbles: false }) overflowChange!: EventEmitter<{
    overflow: OverflowState;
    count: number;
  }>;
  /** Emitted after the overflow popover opens or closes. */
  @Event({ eventName: "openchange", bubbles: false }) openChange!: EventEmitter<{
    open: boolean;
  }>;

  private navEl?: HTMLElement;
  private listEl?: HTMLElement;
  private triggerWrapperEl?: HTMLElement;
  private triggerSlotEl?: HTMLSlotElement;
  private popoverEl?: HTMLElement;
  private overflowController?: OverflowController;
  private loadingOverflow = false;

  protected readonly provider = new ContextProviderController(this, navContext, () => ({
    orientation: () => this.orientation,
    isOverflowed: (element) => this.overflowController?.isOverflowed(element) ?? false,
  }));

  componentDidLoad(): void {
    super.componentDidLoad();
    this.ensureOverflow();
  }

  @Watch("orientation")
  @Watch("overflow")
  syncGroups(): void {
    this.provider.notify();
    this.ensureOverflow();
  }

  /** Opens the overflow popover when items are overflowing. */
  @Method()
  async show(): Promise<void> {
    await Promise.resolve();
    this.overflowController?.open();
  }

  /** Closes the overflow popover. */
  @Method()
  async close(): Promise<void> {
    await Promise.resolve();
    this.overflowController?.close();
  }

  private get isOverflowEnabled(): boolean {
    return this.orientation === "horizontal" && this.overflow !== "scroll";
  }

  /** Loads `OverflowController` only when horizontal overflow is enabled, so vertical/scroll navs pay 0 B. */
  private ensureOverflow(): void {
    if (
      !Build.isBrowser ||
      !this.isOverflowEnabled ||
      this.overflowController !== undefined ||
      this.loadingOverflow
    ) {
      return;
    }
    this.loadingOverflow = true;
    void this.loadOverflow();
  }

  private async loadOverflow(): Promise<void> {
    try {
      const { OverflowController: Controller } =
        await import("../shared/controllers/overflow-controller");
      if (!this.host.isConnected) {
        return;
      }
      this.overflowController = new Controller(this, {
        enabled: () => this.isOverflowEnabled,
        orientation: () => "horizontal",
        mode: () => (this.overflow === "all" ? "all" : "partial"),
        elements: () => ({
          container: this.navEl,
          list: this.listEl,
          triggerWrapper: this.triggerWrapperEl,
          triggerSlot: this.triggerSlotEl,
          popover: this.popoverEl,
        }),
        onItemsChange: () => {
          this.provider.notify();
        },
        onOverflowChange: (details) => {
          this.overflowChange.emit(details);
        },
        onOpenChange: (details) => {
          this.openChange.emit(details);
        },
      });
      this.overflowController.sync();
      this.requestUpdate();
    } finally {
      this.loadingOverflow = false;
    }
  }

  render(): VNode {
    const label = this.accessibleLabel === "" ? undefined : this.accessibleLabel;
    if (!this.isOverflowEnabled) {
      return (
        <Host class={styles.host}>
          <nav
            aria-label={label}
            data-orientation={this.orientation}
            class={cx(navLinks, styles.nav)}
            part="nav"
          >
            <slot />
          </nav>
        </Host>
      );
    }

    const controller = this.overflowController;
    const measured = controller?.measured ?? false;
    const state = controller?.state ?? "none";
    return (
      <Host class={styles.host} onFocusout={controller?.handleFocusOut}>
        <nav
          ref={(el) => {
            this.navEl = el;
          }}
          aria-label={label}
          data-orientation="horizontal"
          data-measured={dataAttr(measured)}
          class={styles.overflowNav}
          part="nav"
        >
          <div
            ref={(el) => {
              this.listEl = el;
            }}
            hidden={state === "all"}
            class={cx(navLinks, styles.overflowList)}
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
            onPointerDown={controller?.handleTriggerPress}
            onClick={controller?.handleTriggerClick}
          >
            <slot
              name="trigger"
              ref={(el) => {
                this.triggerSlotEl = el;
              }}
              onSlotchange={controller?.handleSlotChange}
            />
          </span>
          {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- It only reacts to followed links inside. */}
          <div
            ref={(el) => {
              this.popoverEl = el;
            }}
            popover="auto"
            data-placement={this.placement}
            class={cx(anchored, navLinks, styles.popover)}
            part="popover"
            onClick={controller?.handlePopoverClick}
            onBeforeToggle={controller?.handleBeforeToggle}
            onToggle={controller?.handleToggle}
          >
            <slot name="overflow" />
          </div>
        </nav>
      </Host>
    );
  }
}
