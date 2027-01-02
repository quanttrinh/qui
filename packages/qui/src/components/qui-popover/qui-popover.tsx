import type { EventEmitter, VNode } from "@stencil/core";

import { Mixin, Component, Element, Event, h, Host, Prop } from "@stencil/core";

import type { PopoverDismissEvent } from "../shared/controllers/popover-controller";
import type { PopoverMaxHeight, PopoverPlacement, PopoverSpace } from "../shared/styles/anchored";

import { PopoverController, renderPopoverPanel } from "../shared/controllers/popover-controller";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";

/** A controlled top-layer panel next to an anchor. It emits `dismiss`, and the owner sets `open` to `false`. */
@Component({
  tag: "qui-popover",
  encapsulation: { type: "shadow" },
  // Hide slotted content until the element is defined; SSR hosts carry `.hydrated`.
  globalStyle: "qui-popover:not(:defined):not(.hydrated) { display: none !important; }",
})
export class QuiPopover extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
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
  /** Gap between the anchor and the popover. Defaults to `"sm"`. */
  @Prop() offset?: PopoverSpace;
  /** Minimum distance kept from the viewport edges. Defaults to `"md"`. */
  @Prop() padding?: PopoverSpace;
  /** Maximum height of the panel. Defaults to the available viewport space. */
  @Prop() maxHeight?: PopoverMaxHeight;
  /** Removes the default surface, border, and shadow. */
  @Prop() bare = false;

  /** Emitted when the popover asks its owner to close it. */
  @Event({ eventName: "dismiss", bubbles: false }) dismiss!: EventEmitter<PopoverDismissEvent>;

  private panelEl?: HTMLDivElement;

  protected readonly popover = new PopoverController(this, {
    isOpen: () => this.open,
    getPanel: () => this.panelEl,
    getAnchor: () => {
      // Stencil 5.0.0-rc.27 also sets property-only props from attributes, as strings.
      if (this.anchor instanceof HTMLElement) {
        return this.anchor;
      }
      const sibling = this.host.previousElementSibling;
      return sibling instanceof HTMLElement ? sibling : undefined;
    },
    getFocusRoot: () => this.host,
    onDismiss: (detail) => {
      this.dismiss.emit(detail);
    },
  });

  render(): VNode {
    return (
      <Host>
        {renderPopoverPanel(
          {
            open: this.open,
            placement: this.placement,
            noFlip: this.noFlip,
            sameWidth: this.sameWidth,
            offset: this.offset,
            padding: this.padding,
            maxHeight: this.maxHeight,
            bare: this.bare,
            part: "content",
            panelRef: (el) => {
              this.panelEl = el;
            },
          },
          <slot />,
        )}
      </Host>
    );
  }
}
