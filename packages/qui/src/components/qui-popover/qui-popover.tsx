import type { EventEmitter, VNode } from "@stencil/core";

import { Mixin, Build, Component, Element, Event, h, Host, Prop } from "@stencil/core";

import { css, cx, positionTry } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { ShadowStylesMixin } from "../shared/mixins";

/** Emitted when the popover asks its owner to close it. */
export interface PopoverDismissEvent {
  reason: "outside" | "escape";
}

/** Shrinks the panel to the space left between its anchor and the viewport edge. */
const shrink = {
  // Shorthands such as `maxH` are not expanded here.
  maxHeight: "calc(100% - var(--qui-popover-offset) - var(--qui-popover-padding))",
};
const fit = positionTry(shrink);

/** Also centers the panel and slides it into view, for panels too wide for either edge. */
const slide = positionTry({
  ...shrink,
  positionArea: "self-block-end span-all",
  insetBlockStart: "var(--qui-popover-offset)",
  insetBlockEnd: "auto",
});

/**
 * Native CSS anchor positioning. The panel opens on the preferred side, flips
 * when it does not fit, and only shrinks when neither side fits.
 */
const anchored = css({
  display: "flex",
  flexDir: "column",
  boxSizing: "border-box",
  pos: "fixed",
  inset: "auto",
  m: "0",
  p: "0",
  // `self` follows the direction of the panel, not the page.
  positionArea: "self-block-end span-self-inline-end",
  // Insets shrink the anchor area, so the gap flips with the panel.
  insetBlockStart: "var(--qui-popover-offset)",
  maxW: "calc(100vw - 2 * var(--qui-popover-padding))",
  maxH: "var(--qui-popover-max-height, none)",
  // Chromium ignores fallbacks after the fifth.
  positionTryFallbacks: `flip-block, flip-inline, flip-block flip-inline, ${slide}, ${slide} flip-block`,
  "&[data-placement=bottom-end]": { positionArea: "self-block-end span-self-inline-start" },
  "&[data-placement^=top]": {
    insetBlockStart: "auto",
    insetBlockEnd: "var(--qui-popover-offset)",
  },
  "&[data-placement=top-start]": { positionArea: "self-block-start span-self-inline-end" },
  "&[data-placement=top-end]": { positionArea: "self-block-start span-self-inline-start" },
  "&[data-flip=false]": { positionTryFallbacks: `flip-inline, ${fit}` },
  "&[data-same-width]": { w: "anchor" },
  "&[hidden]": { display: "none" },
});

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

/** Preferred side and alignment of a popover relative to its anchor. */
export type PopoverPlacement = "bottom-start" | "bottom-end" | "top-start" | "top-end";

/**
 * Renders its children in the top layer with the native popover API and
 * positions them next to an anchor with native CSS anchor positioning. The
 * anchor is passed as the popover's `source`, so it works across shadow roots.
 *
 * The popover is controlled: it emits `dismiss` when the user clicks outside
 * or presses Escape, and the owner closes it by setting `open` to `false`.
 *
 * @slot - The popover content.
 */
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
  /**
   * The anchor element. Property-only. Defaults to the previous element
   * sibling, so `<button>…</button><qui-popover>…</qui-popover>` just works.
   */
  @Prop({ attribute: null }) anchor?: HTMLElement;
  /** Preferred side and alignment relative to the anchor. */
  @Prop() placement: PopoverPlacement = "bottom-start";
  /** Whether the popover flips sides when space runs out. Defaults to `true`. */
  @Prop() flip?: boolean;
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
  /** Whether an outside press asks the owner to close. Defaults to `true`. */
  @Prop() closeOnOutsideClick?: boolean;
  /** Whether Escape asks the owner to close. Defaults to `true`. */
  @Prop() closeOnEscape?: boolean;

  /** Emitted when the popover asks its owner to close it. */
  @Event({ eventName: "dismiss" }) dismiss!: EventEmitter<PopoverDismissEvent>;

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
      // Browsers focus `autofocus` content when a popover opens, but miss slotted content.
      this.host.querySelector<HTMLElement>("[autofocus]")?.focus();
      this.listen();
    }
  }

  private resolveAnchor(): HTMLElement | undefined {
    if (this.anchor !== undefined) {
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
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (this.closeOnOutsideClick === false) {
      return;
    }
    const path = event.composedPath();
    if (path.includes(this.host) || path.includes(this.resolveAnchor() ?? this.host)) {
      return;
    }
    this.dismiss.emit({ reason: "outside" });
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.closeOnEscape === false || event.key !== "Escape") {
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
          data-flip={this.flip === false ? "false" : undefined}
          data-same-width={this.sameWidth ? "" : undefined}
          style={{
            "--qui-popover-offset": `${this.offset}px`,
            "--qui-popover-padding": `${this.padding}px`,
            ...(this.maxHeight === undefined
              ? {}
              : { "--qui-popover-max-height": `${this.maxHeight}px` }),
          }}
          class={cx(anchored, this.bare ? styles.bare : styles.surface)}
          part="content"
        >
          <slot />
        </div>
      </Host>
    );
  }
}
