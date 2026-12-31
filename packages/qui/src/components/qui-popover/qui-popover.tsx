import type { EventEmitter, VNode } from "@stencil/core";

import { Mixin, Build, Component, Element, Event, h, Host, Prop } from "@stencil/core";

import { css, cx } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { PopoverPlacement } from "../shared/styles/anchored";

import { clientStyle } from "../shared/helpers/dom/client-style";
import { followAnchor } from "../shared/helpers/dom/follow-anchor";
import { ShadowStylesMixin } from "../shared/mixins";
import { anchored } from "../shared/styles/anchored";

export interface PopoverDismissEvent {
  reason: "outside" | "escape";
}

const styles = {
  host: css({ display: "contents" }),
  surface: css({
    p: "3",
    overflowY: "auto",
    bgColor: `var(--qui-popover-surface-color, ${token("colors.surfaceContainer")})`,
    // The browser gives popovers its own text color, so set the theme's.
    color: `var(--qui-popover-text-color, ${token("colors.onSurface")})`,
    borderWidth: "1px",
    borderColor: `var(--qui-popover-border-color, ${token("colors.outlineVariant")})`,
    rounded: "floating",
    shadow: "floating",
  }),
  bare: css({
    overflow: "visible",
    bgColor: "transparent",
    borderWidth: "0",
  }),
};

/** A controlled top-layer panel next to an anchor. It emits `dismiss`, and the owner sets `open` to `false`. */
@Component({
  tag: "qui-popover",
  encapsulation: { type: "shadow" },
  // Hide slotted content until the element is defined; SSR hosts carry `.hydrated`.
  globalStyle: "qui-popover:not(:defined):not(.hydrated) { display: none !important; }",
})
export class QuiPopover extends Mixin(ShadowStylesMixin) {
  @Element() host!: HTMLQuiPopoverElement;

  /** Whether the popover is visible. */
  @Prop() open = false;
  /** The anchor element. Property-only. Defaults to the previous sibling. */
  @Prop({ attribute: null }) anchor?: HTMLElement;
  /** Preferred side and alignment relative to the anchor. */
  @Prop() placement: PopoverPlacement = "bottom-start";
  /** Keeps the popover on its side when space runs out. */
  @Prop() noFlip = false;
  /** Whether the popover matches the anchor width. */
  @Prop() sameWidth = false;
  /** Gap in pixels between the anchor and the popover. */
  @Prop() offset = 4;
  /** Minimum distance in pixels kept from the viewport edges. */
  @Prop() padding = 8;
  /** Maximum height of the panel. Defaults to the available viewport space. */
  @Prop() maxHeight?: number;
  /** Removes the default surface, border, and shadow. */
  @Prop() bare = false;

  /** Emitted when the popover asks its owner to close it. */
  @Event({ eventName: "dismiss", bubbles: false }) dismiss!: EventEmitter<PopoverDismissEvent>;

  private panelEl?: HTMLDivElement;
  /** The anchor the panel is currently shown against. */
  private shownAnchor?: HTMLElement | null;

  componentDidRender(): void {
    this.sync();
  }

  disconnectedCallback(): void {
    if (!Build.isServer) {
      this.unlisten();
      this.shownAnchor = undefined;
    }
  }

  private sync(): void {
    if (Build.isServer) {
      return;
    }
    const panel = this.panelEl;
    if (!panel || !panel.isConnected) {
      return;
    }
    const anchor = this.open ? (this.resolveAnchor() ?? null) : undefined;
    if (anchor === this.shownAnchor) {
      return;
    }
    if (this.shownAnchor !== undefined) {
      panel.hidePopover();
      this.unlisten();
    }
    this.shownAnchor = anchor;
    if (anchor !== undefined) {
      panel.showPopover(anchor === null ? undefined : { source: anchor });
      followAnchor(panel, anchor);
      this.focusContent();
      this.listen();
    }
  }

  /** Browsers focus `autofocus` content when a popover opens, but miss slotted content. */
  private readonly focusContent = (): void => {
    const target = this.host.querySelector<HTMLElement>("[autofocus]");
    target?.focus();
    // Stencil hides components until the outermost one has loaded, and hidden content cannot get focus.
    if (target?.checkVisibility({ visibilityProperty: true }) === false) {
      window.addEventListener("appload", this.focusContent, { once: true });
    }
  };

  private resolveAnchor(): HTMLElement | undefined {
    // Stencil 5.0.0-rc.27 also sets property-only props from attributes, as strings.
    if (this.anchor instanceof HTMLElement) {
      return this.anchor;
    }
    const sibling = this.host.previousElementSibling;
    return sibling instanceof HTMLElement ? sibling : undefined;
  }

  private listen(): void {
    const doc = this.host.ownerDocument;
    doc.addEventListener("pointerdown", this.handlePointerDown, true);
    doc.addEventListener("keydown", this.handleKeyDown);
  }

  private unlisten(): void {
    const doc = this.host.ownerDocument;
    doc.removeEventListener("pointerdown", this.handlePointerDown, true);
    doc.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("appload", this.focusContent);
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    const path = event.composedPath();
    if (path.includes(this.host) || path.includes(this.resolveAnchor() ?? this.host)) {
      return;
    }
    this.dismiss.emit({ reason: "outside" });
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    // An anchor that handles Escape itself, such as a select, prevents the default.
    if (event.defaultPrevented || event.key !== "Escape") {
      return;
    }
    // One Escape closes one layer, so a dialog around the popover stays open.
    event.preventDefault();
    this.dismiss.emit({ reason: "escape" });
  };

  render(): VNode {
    return (
      <Host>
        <div
          ref={(el) => {
            this.panelEl = el;
          }}
          popover="manual"
          hidden={!this.open}
          data-placement={this.placement}
          data-no-flip={this.noFlip ? "" : undefined}
          data-same-width={this.sameWidth ? "" : undefined}
          style={clientStyle({
            "--qui-popover-offset": `${this.offset}px`,
            "--qui-popover-padding": `${this.padding}px`,
            ...(this.maxHeight === undefined
              ? {}
              : { "--qui-popover-max-height": `${this.maxHeight}px` }),
          })}
          class={cx(anchored, this.bare ? styles.bare : styles.surface)}
          part="content"
        >
          <slot />
        </div>
      </Host>
    );
  }
}
