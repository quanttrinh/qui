import type { VNode } from "@stencil/core";

import { Build, h } from "@stencil/core";

import { css, cx } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { PopoverMaxHeight, PopoverPlacement, PopoverSpace } from "../../styles/anchored";
import type { ReactiveControllerHost } from "../reactive-controller";

import { followAnchor } from "../../helpers/dom/follow-anchor";
import { anchored } from "../../styles/anchored";
import { ReactiveControllerBase } from "../reactive-controller";

export interface PopoverDismissEvent {
  reason: "outside" | "escape";
}

export interface PopoverControllerOptions {
  readonly isOpen: () => boolean;
  readonly getPanel: () => HTMLElement | undefined;
  /** Defaults to `panel.previousElementSibling` when omitted. */
  readonly getAnchor?: () => HTMLElement | undefined;
  /** Root searched for `[autofocus]` when the panel opens. Defaults to `panel`. */
  readonly getFocusRoot?: () => ParentNode | undefined;
  readonly onDismiss: (event: PopoverDismissEvent) => void;
}

export interface PopoverPanelProps {
  readonly key?: string;
  readonly open: boolean;
  readonly placement?: PopoverPlacement;
  readonly noFlip?: boolean;
  readonly sameWidth?: boolean;
  readonly offset?: PopoverSpace;
  readonly padding?: PopoverSpace;
  readonly maxHeight?: PopoverMaxHeight;
  readonly bare?: boolean;
  readonly part?: string;
  readonly panelRef: (element?: HTMLDivElement) => void;
}

const popoverPanelStyles = {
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

/** Renders the shared `popover="manual"` panel used by `qui-popover`, option lists, and pickers. */
export function renderPopoverPanel(
  props: PopoverPanelProps,
  children?: VNode | VNode[] | false,
): VNode {
  return (
    <div
      key={props.key}
      ref={props.panelRef}
      popover="manual"
      hidden={!props.open}
      data-placement={props.placement ?? "bottom-start"}
      data-no-flip={props.noFlip ? "" : undefined}
      data-same-width={props.sameWidth ? "" : undefined}
      data-offset={props.offset}
      data-padding={props.padding}
      data-max-height={props.maxHeight}
      class={cx(anchored, props.bare ? popoverPanelStyles.bare : popoverPanelStyles.surface)}
      part={props.part}
    >
      {children}
    </div>
  );
}

/** Manages a controlled `popover="manual"` panel: top-layer sync, anchor positioning, autofocus, and dismiss. */
export class PopoverController extends ReactiveControllerBase {
  private readonly options: PopoverControllerOptions;
  /** The anchor the panel is currently shown against. */
  private shownAnchor?: HTMLElement | null;

  constructor(host: ReactiveControllerHost, options: PopoverControllerOptions) {
    super(host);
    this.options = options;
  }

  hostDidRender(): void {
    this.sync();
  }

  hostDisconnected(): void {
    if (!Build.isServer) {
      this.unlisten();
      this.shownAnchor = undefined;
    }
  }

  private sync(): void {
    if (Build.isServer) {
      return;
    }
    const panel = this.options.getPanel();
    if (panel === undefined || !panel.isConnected) {
      return;
    }
    const anchor = this.options.isOpen() ? (this.resolveAnchor(panel) ?? null) : undefined;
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

  /** Browsers focus `autofocus` content when a popover opens, but miss slotted or late-revealed content. */
  private readonly focusContent = (): void => {
    const root = this.options.getFocusRoot?.() ?? this.options.getPanel();
    const target = root?.querySelector<HTMLElement>("[autofocus]");
    target?.focus();
    // Stencil hides components until the outermost one has loaded, and hidden content cannot get focus.
    if (target?.checkVisibility({ visibilityProperty: true }) === false) {
      window.addEventListener("appload", this.focusContent, { once: true });
    }
  };

  private resolveAnchor(panel: HTMLElement): HTMLElement | undefined {
    if (this.options.getAnchor !== undefined) {
      return this.options.getAnchor();
    }
    const sibling = panel.previousElementSibling;
    return sibling instanceof HTMLElement ? sibling : undefined;
  }

  private listen(): void {
    const doc = this.hostElement.ownerDocument;
    doc.addEventListener("pointerdown", this.handlePointerDown, true);
    doc.addEventListener("keydown", this.handleKeyDown);
  }

  private unlisten(): void {
    const doc = this.hostElement.ownerDocument;
    doc.removeEventListener("pointerdown", this.handlePointerDown, true);
    doc.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("appload", this.focusContent);
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    const panel = this.options.getPanel();
    if (panel === undefined) {
      return;
    }
    const path = event.composedPath();
    const anchor = this.resolveAnchor(panel);
    if (path.includes(panel) || (anchor !== undefined && path.includes(anchor))) {
      return;
    }
    this.options.onDismiss({ reason: "outside" });
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    // An anchor that handles Escape itself, such as a select, prevents the default.
    if (event.defaultPrevented || event.key !== "Escape") {
      return;
    }
    // One Escape closes one layer, so a dialog around the popover stays open.
    event.preventDefault();
    this.options.onDismiss({ reason: "escape" });
  };
}
