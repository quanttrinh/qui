import type { EventEmitter, VNode } from "@stencil/core";

import { Mixin, Build, Component, Element, Event, h, Host, Method, Prop } from "@stencil/core";

import { css, cx } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { RovingEntry } from "../shared/helpers/roving-focus";
import type { PopoverPlacement } from "../shared/styles/anchored";

import { ContextProviderController } from "../shared/controllers";
import { setAriaLabelledBy } from "../shared/helpers/aria/aria";
import { hasFocusInside } from "../shared/helpers/dom/focus";
import { followAnchor } from "../shared/helpers/dom/follow-anchor";
import { RovingFocusRegistry } from "../shared/helpers/roving-focus";
import { ControllerHostMixin, ShadowStylesMixin } from "../shared/mixins";
import { anchored } from "../shared/styles/anchored";
import { floatingRows } from "../shared/styles/floating-rows";
import { menuContext } from "./context";

const styles = {
  host: css({ display: "inline-block" }),
  trigger: css({ display: "contents" }),
  menu: css({
    ...floatingRows,
    bgColor: `var(--qui-menu-surface-color, ${token("colors.surfaceContainer")})`,
    borderColor: `var(--qui-menu-border-color, ${token("colors.outlineVariant")})`,
    // A page's CSS reset wins over `::slotted()` unless a rule is `!important`.
    "& ::slotted(hr)": {
      flexShrink: 0,
      h: "1px!",
      mx: "2!",
      my: "1!",
      borderWidth: "0!",
      bgColor: "outlineVariant",
    },
  }),
};

/** The focused element, also inside shadow roots. */
function deepActiveElement(root: DocumentOrShadowRoot): Element | null {
  const active = root.activeElement;
  return active?.shadowRoot?.activeElement ? deepActiveElement(active.shadowRoot) : active;
}

/** A menu of actions that opens from the control in its `trigger` slot. */
@Component({
  tag: "qui-menu",
  encapsulation: { type: "shadow" },
  // Hide the items until the element is defined; SSR hosts carry `.hydrated`.
  globalStyle:
    "qui-menu:not(:defined):not(.hydrated) > :not([slot=trigger]) { display: none !important; }",
})
export class QuiMenu extends Mixin(ShadowStylesMixin, ControllerHostMixin) {
  @Element() host!: HTMLQuiMenuElement;

  /** Preferred side and alignment relative to the trigger. */
  @Prop() placement: PopoverPlacement = "bottom-start";

  /** Emitted after the menu opens or closes. */
  @Event({ eventName: "openchange", bubbles: false }) openChange!: EventEmitter<{
    open: boolean;
  }>;

  private menuEl?: HTMLElement;
  private triggerSlot?: HTMLSlotElement;
  /** Gets focus back when the menu closes. */
  private returnFocusTo?: HTMLElement;
  private wasOpenOnPress = false;

  private readonly items = new RovingFocusRegistry();
  protected readonly provider = new ContextProviderController(this, menuContext, () => ({
    items: this.items,
    close: this.hide,
  }));

  componentDidRender(): void {
    super.componentDidRender();
    this.syncTrigger();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    // A removed popover closes without an event.
    if (!Build.isServer) {
      this.syncTrigger(false);
    }
  }

  /** Opens the menu and focuses its first item. */
  @Method()
  async show(): Promise<void> {
    await Promise.resolve();
    this.open(this.items.enabled()[0]);
  }

  /** Closes the menu. */
  @Method()
  async close(): Promise<void> {
    await Promise.resolve();
    this.hide();
  }

  private get isOpen(): boolean {
    return this.menuEl?.matches(":popover-open") ?? false;
  }

  private get trigger(): Element | undefined {
    return this.triggerSlot?.assignedElements()[0];
  }

  /** Without an item, focus goes to the menu, so the arrow keys work after a click. */
  private open(entry?: RovingEntry): void {
    const { menuEl, trigger } = this;
    if (menuEl === undefined || !menuEl.isConnected) {
      return;
    }
    if (!this.isOpen) {
      const active = deepActiveElement(this.host.ownerDocument);
      this.returnFocusTo = active instanceof HTMLElement ? active : undefined;
      menuEl.showPopover(trigger instanceof HTMLElement ? { source: trigger } : undefined);
      followAnchor(menuEl, trigger);
    }
    (entry?.control ?? menuEl).focus({ preventScroll: entry === undefined });
  }

  private readonly hide = (): void => {
    if (this.isOpen) {
      this.menuEl?.hidePopover();
    }
  };

  private syncTrigger(open = this.isOpen): void {
    const { menuEl, trigger } = this;
    if (trigger === undefined || menuEl === undefined) {
      return;
    }
    // ARIA belongs on the native button, which other components keep in their shadow root.
    const prefix = trigger instanceof HTMLButtonElement ? "aria-" : "";
    trigger.setAttribute(`${prefix}haspopup`, "menu");
    trigger.setAttribute(`${prefix}expanded`, String(open));
    setAriaLabelledBy(menuEl, [trigger]);
  }

  private readonly handleSlotChange = (): void => {
    this.syncTrigger();
  };

  /** Pressing the trigger closes an open menu natively, so the click must not open it again. */
  private readonly handleTriggerPress = (): void => {
    this.wasOpenOnPress = this.isOpen;
  };

  private readonly handleTriggerClick = (event: MouseEvent): void => {
    const fromKeyboard = event.detail === 0;
    if (this.isOpen || (this.wasOpenOnPress && !fromKeyboard)) {
      this.hide();
      return;
    }
    // Safari does not focus a clicked button.
    const button = event.composedPath().find((target) => target instanceof HTMLButtonElement);
    button?.focus({ preventScroll: true });
    this.open(fromKeyboard ? this.items.enabled()[0] : undefined);
  };

  private readonly handleTriggerKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      this.open(this.items.enabled().at(event.key === "ArrowDown" ? 0 : -1));
    }
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Tab") {
      // Focus returns to the trigger first, so Tab continues from there.
      this.hide();
      return;
    }
    const enabled = this.items.enabled();
    const current = enabled.findIndex(({ host }) => host.matches(":focus-within"));
    const next =
      this.items.fromKey(event, enabled[current]?.value ?? "", {
        orientation: "vertical",
        loop: true,
      }) ?? this.fromCharacter(event, enabled, current);
    next?.control.focus();
  };

  /** The next item that starts with the typed character. */
  private fromCharacter(
    event: KeyboardEvent,
    enabled: RovingEntry[],
    current: number,
  ): RovingEntry | undefined {
    if (event.key.length !== 1 || event.key === " " || event.ctrlKey || event.metaKey) {
      return undefined;
    }
    const character = event.key.toLocaleLowerCase();
    return [...enabled.slice(current + 1), ...enabled.slice(0, current + 1)].find(({ host }) =>
      host.textContent.trim().toLocaleLowerCase().startsWith(character),
    );
  }

  private readonly handleBeforeToggle = (event: Pick<ToggleEvent, "newState">): void => {
    // The browser does not return focus from slotted items. A click elsewhere has already moved it.
    if (event.newState === "closed" && hasFocusInside(this.host)) {
      this.returnFocusTo?.focus({ preventScroll: true });
    }
  };

  private readonly handleToggle = (event: Pick<ToggleEvent, "newState">): void => {
    const open = event.newState === "open";
    this.syncTrigger(open);
    this.openChange.emit({ open });
  };

  private readonly handleFocusOut = (event: FocusEvent): void => {
    const { relatedTarget } = event;
    if (relatedTarget instanceof Node && !this.host.contains(relatedTarget)) {
      this.hide();
    }
  };

  render(): VNode {
    return (
      <Host class={styles.host} onFocusout={this.handleFocusOut}>
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- The slotted control is the interactive element. */}
        <span
          class={styles.trigger}
          onPointerDown={this.handleTriggerPress}
          onClick={this.handleTriggerClick}
          onKeyDown={this.handleTriggerKeyDown}
        >
          <slot
            name="trigger"
            ref={(el) => {
              this.triggerSlot = el;
            }}
            onSlotchange={this.handleSlotChange}
          />
        </span>
        <div
          ref={(el) => {
            this.menuEl = el;
          }}
          popover="auto"
          role="menu"
          tabIndex={-1}
          data-placement={this.placement}
          class={cx(anchored, styles.menu)}
          part="menu"
          onKeyDown={this.handleKeyDown}
          onBeforeToggle={this.handleBeforeToggle}
          onToggle={this.handleToggle}
        >
          <slot />
        </div>
      </Host>
    );
  }
}
