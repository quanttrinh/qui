import { Build } from "@stencil/core";

import type { ReactiveControllerHost } from "../reactive-controller";
import type {
  MeasureItem,
  OverflowChangeDetails,
  OverflowMode,
  OverflowOrientation,
  OverflowState,
} from "./layout";

import { setAriaLabelledBy } from "../../helpers/aria/aria";
import { deepActiveElement, hasFocusInside } from "../../helpers/dom/focus";
import { followAnchor } from "../../helpers/dom/follow-anchor";
import { ReactiveControllerBase } from "../reactive-controller";
import { computeOverflowPlan } from "./layout";

export type {
  MeasureItem,
  OverflowChangeDetails,
  OverflowMode,
  OverflowOrientation,
  OverflowState,
} from "./layout";

const OVERFLOW_SLOT = "overflow";
const HIDDEN_SLOT = "none";
const TRIGGER_SLOT = "trigger";

const FOCUSABLE_SELECTOR =
  'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

const OBSERVED_ATTRIBUTES = ["disabled", "hidden", "size", "variant", "icon-only", "aria-current"];

/** Focuses the element itself or the first focusable control inside its shadow root. */
function focusFirstControl(element: Element | undefined): void {
  if (!(element instanceof HTMLElement)) {
    return;
  }
  const inner = element.shadowRoot?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
  (inner ?? element).focus({ preventScroll: true });
}

interface OverflowElements {
  readonly container?: HTMLElement;
  readonly list?: HTMLElement;
  readonly triggerWrapper?: HTMLElement;
  readonly triggerSlot?: HTMLSlotElement;
  readonly popover?: HTMLElement;
}

export interface OverflowControllerOptions {
  readonly enabled: () => boolean;
  readonly orientation: () => OverflowOrientation;
  readonly mode: () => OverflowMode;
  readonly elements: () => OverflowElements;
  readonly onItemsChange?: () => void;
  readonly onOverflowChange?: (details: OverflowChangeDetails) => void;
  readonly onOpenChange?: (details: { open: boolean }) => void;
}

function parsePixels(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function sizeOf(element: Element, orientation: OverflowOrientation): number {
  const rect = element.getBoundingClientRect();
  return orientation === "vertical" ? rect.height : rect.width;
}

function paddingAlong(style: CSSStyleDeclaration, orientation: OverflowOrientation): number {
  return orientation === "vertical"
    ? parsePixels(style.paddingBlockStart) + parsePixels(style.paddingBlockEnd)
    : parsePixels(style.paddingInlineStart) + parsePixels(style.paddingInlineEnd);
}

function maxBlockSizeOf(container: HTMLElement, host: HTMLElement): number | undefined {
  const containerMax = Number.parseFloat(getComputedStyle(container).maxBlockSize);
  const hostMax = Number.parseFloat(getComputedStyle(host).maxBlockSize);
  const finite = [containerMax, hostMax].filter((value) => Number.isFinite(value));
  return finite.length === 0 ? undefined : Math.min(...finite);
}

function setsEqual(left: ReadonlySet<Element>, right: ReadonlySet<Element>): boolean {
  if (left.size !== right.size) {
    return false;
  }
  for (const item of left) {
    if (!right.has(item)) {
      return false;
    }
  }
  return true;
}

/** Moves overflowing light-DOM children between the default slot and a named `overflow` disclosure popover. */
export class OverflowController extends ReactiveControllerBase {
  state: OverflowState = "none";
  count = 0;
  measured = false;

  private readonly options: OverflowControllerOptions;
  private resizeObserver?: ResizeObserver;
  private mutationObserver?: MutationObserver;
  private hostAttributeObserver?: MutationObserver;
  private rafId?: number;
  private observedContainer?: HTMLElement;
  private observedSize?: number;
  private active = false;
  private dirty = true;
  private lastOrientation?: OverflowOrientation;
  private lastMode?: OverflowMode;
  private lastAvailable?: number;
  private lastInlineSize = 0;
  private triggerSize?: number;
  private cachedGap?: number;
  private itemSizes = new WeakMap<HTMLElement, number>();
  private watchedElements = new WeakSet<HTMLElement>();
  private watchedStylesheet?: HTMLLinkElement;
  private stylesheetUnavailable = false;
  private overflowSet = new Set<Element>();
  private fontsListenerAttached = false;
  private disposed = false;
  private returnFocusTo?: HTMLElement;
  private wasOpenOnPress = false;

  constructor(host: ReactiveControllerHost, options: OverflowControllerOptions) {
    super(host);
    this.options = options;
  }

  /** Whether `element` is currently assigned to the overflow popover. */
  isOverflowed(element: Element): boolean {
    return this.overflowSet.has(element);
  }

  get isOpen(): boolean {
    return this.options.elements().popover?.matches(":popover-open") ?? false;
  }

  private get trigger(): Element | undefined {
    return this.options.elements().triggerSlot?.assignedElements()[0];
  }

  hostDidLoad(): void {
    this.sync();
  }

  hostDidRender(): void {
    this.sync();
    if (this.options.enabled()) {
      this.syncTrigger();
    }
  }

  hostDisconnected(): void {
    this.disposed = true;
    this.teardown();
    if (!Build.isServer) {
      this.syncTrigger(false);
    }
  }

  /** Opens the overflow popover when items are overflowing. */
  open(): void {
    const { popover } = this.options.elements();
    const { trigger } = this;
    if (popover === undefined || !popover.isConnected || this.state === "none") {
      return;
    }
    if (!this.isOpen) {
      const active = deepActiveElement(this.hostElement.ownerDocument);
      this.returnFocusTo = active instanceof HTMLElement ? active : undefined;
      popover.showPopover(trigger instanceof HTMLElement ? { source: trigger } : undefined);
      followAnchor(popover, trigger);
    }
  }

  /** Closes the overflow popover. */
  readonly close = (): void => {
    if (this.isOpen) {
      this.options.elements().popover?.hidePopover();
    }
  };

  /** Keeps the trigger's ARIA state and popover label in sync. */
  syncTrigger(open = this.isOpen): void {
    const { popover } = this.options.elements();
    const { trigger } = this;
    if (trigger === undefined || popover === undefined) {
      return;
    }
    const attr = `${trigger instanceof HTMLButtonElement ? "aria-" : ""}expanded`;
    const next = String(open);
    if (trigger.getAttribute(attr) !== next) {
      trigger.setAttribute(attr, next);
    }
    setAriaLabelledBy(popover, [trigger]);
  }

  readonly handleSlotChange = (): void => {
    this.syncTrigger();
    this.invalidate();
  };

  readonly handleTriggerPress = (): void => {
    this.wasOpenOnPress = this.isOpen;
  };

  readonly handleTriggerClick = (event: MouseEvent): void => {
    const fromKeyboard = event.detail === 0;
    if (this.isOpen || (this.wasOpenOnPress && !fromKeyboard)) {
      this.close();
      return;
    }
    // Safari does not focus a clicked button.
    const button = event.composedPath().find((target) => target instanceof HTMLButtonElement);
    button?.focus({ preventScroll: true });
    this.open();
  };

  readonly handlePopoverClick = (event: MouseEvent): void => {
    const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey;
    if (!opensElsewhere && event.composedPath().some((el) => el instanceof HTMLAnchorElement)) {
      this.close();
    }
  };

  readonly handleBeforeToggle = (event: Pick<ToggleEvent, "newState">): void => {
    if (event.newState === "closed" && hasFocusInside(this.hostElement)) {
      this.returnFocusTo?.focus({ preventScroll: true });
    }
  };

  readonly handleToggle = (event: Pick<ToggleEvent, "newState">): void => {
    const open = event.newState === "open";
    this.syncTrigger(open);
    this.options.onOpenChange?.({ open });
  };

  readonly handleFocusOut = (event: FocusEvent): void => {
    const { relatedTarget } = event;
    if (relatedTarget instanceof Node && !this.hostElement.contains(relatedTarget)) {
      this.close();
    }
  };

  /** Re-attaches observers if needed and recalculates overflow when inputs changed. */
  sync(): void {
    if (!Build.isBrowser) {
      return;
    }
    this.disposed = false;
    const enabled = this.options.enabled();
    if (!enabled) {
      if (this.active) {
        this.teardown();
        this.requestUpdate();
      }
      return;
    }

    const { container } = this.options.elements();
    if (container === undefined) {
      return;
    }
    this.watchHostStylesheet();
    // Measuring before the shadow stylesheet loads caches unstyled widths and gaps.
    if (
      this.watchedStylesheet !== undefined &&
      this.watchedStylesheet.sheet === null &&
      !this.stylesheetUnavailable
    ) {
      return;
    }
    const orientation = this.options.orientation();
    const mode = this.options.mode();
    if (
      this.active &&
      !this.dirty &&
      container === this.observedContainer &&
      orientation === this.lastOrientation &&
      mode === this.lastMode
    ) {
      return;
    }
    if (this.lastOrientation !== undefined && this.lastOrientation !== orientation) {
      this.clearSizeCache();
    }
    this.lastOrientation = orientation;
    this.lastMode = mode;
    this.dirty = true;
    this.ensureObservers(container);
    this.recalculate();
  }

  /** Invalidates cached item widths/heights and recalculates on demand. */
  invalidate(): void {
    if (!Build.isBrowser || !this.active) {
      return;
    }
    this.clearSizeCache();
    this.recalculate();
  }

  private clearSizeCache(): void {
    this.itemSizes = new WeakMap<HTMLElement, number>();
    this.triggerSize = undefined;
    this.cachedGap = undefined;
    this.observedSize = undefined;
    this.lastAvailable = undefined;
    this.lastInlineSize = 0;
    this.dirty = true;
  }

  private scheduleRecalculate(): void {
    if (this.rafId !== undefined) {
      return;
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = undefined;
      if (!this.disposed && this.active) {
        this.recalculate();
      }
    });
  }

  private ensureObservers(container: HTMLElement): void {
    this.active = true;
    if (this.resizeObserver === undefined) {
      this.resizeObserver = new ResizeObserver((entries) => {
        const box = entries.at(-1)?.contentBoxSize[0];
        if (box !== undefined) {
          this.observedSize =
            this.options.orientation() === "vertical" ? box.blockSize : box.inlineSize;
        }
        this.scheduleRecalculate();
      });
    }
    if (this.observedContainer !== container) {
      this.resizeObserver.disconnect();
      this.resizeObserver.observe(container);
      this.observedContainer = container;
      this.observedSize = undefined;
    }
    if (this.mutationObserver === undefined) {
      this.mutationObserver = new MutationObserver((records) => {
        this.clearSizeCache();
        this.recalculate();
        this.scheduleReadyChecks(records);
      });
      // `slot` is excluded so our own slot assignments never re-trigger this observer.
      this.mutationObserver.observe(this.hostElement, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: OBSERVED_ATTRIBUTES,
      });
    }
    if (this.hostAttributeObserver === undefined) {
      this.hostAttributeObserver = new MutationObserver(() => {
        this.observedSize = undefined;
        this.dirty = true;
        this.recalculate();
      });
      // Separate observer so `observe()` on the same host does not replace the child/subtree watch.
      this.hostAttributeObserver.observe(this.hostElement, {
        attributes: true,
        attributeFilter: ["style", "class"],
      });
    }
    if (!this.fontsListenerAttached && "fonts" in this.hostElement.ownerDocument) {
      this.fontsListenerAttached = true;
      void this.watchFonts();
    }
    // Initial children predate the mutation observer, so watch their styles too.
    for (const child of this.managedChildren()) {
      if (child.localName.includes("-")) {
        void this.watchElementReady(child);
      }
    }
  }

  /** Re-measures after the component's own shadow stylesheet finishes loading. */
  private watchHostStylesheet(): void {
    const link =
      this.hostElement.shadowRoot?.querySelector<HTMLLinkElement>("link[data-qui-styles]");
    if (link === null || link === undefined || link === this.watchedStylesheet) {
      return;
    }
    this.watchedStylesheet = link;
    this.stylesheetUnavailable = false;
    if (link.sheet === null) {
      link.addEventListener("load", this.handleHostStylesheetLoad, { once: true });
      link.addEventListener("error", this.handleHostStylesheetError, { once: true });
    }
  }

  private readonly handleHostStylesheetLoad = (): void => {
    this.clearSizeCache();
    if (!this.disposed) {
      this.sync();
    }
  };

  private readonly handleHostStylesheetError = (): void => {
    this.stylesheetUnavailable = true;
    this.handleHostStylesheetLoad();
  };

  /** Re-measures after newly appended custom elements finish upgrading and loading styles. */
  private scheduleReadyChecks(records: readonly MutationRecord[]): void {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof HTMLElement && node.localName.includes("-")) {
          void this.watchElementReady(node);
        }
      }
    }
  }

  private async watchElementReady(element: HTMLElement): Promise<void> {
    if (this.watchedElements.has(element)) {
      return;
    }
    this.watchedElements.add(element);
    if (!("componentOnReady" in element)) {
      await customElements.whenDefined(element.localName);
    }
    if ("componentOnReady" in element) {
      await (
        element as HTMLElement & { componentOnReady: () => Promise<unknown> }
      ).componentOnReady();
    }
    if (this.disposed || !this.active) {
      return;
    }
    const refresh = (): void => {
      if (!this.disposed && this.active) {
        this.clearSizeCache();
        this.recalculate();
      }
    };
    refresh();
    const link = element.shadowRoot?.querySelector<HTMLLinkElement>("link[data-qui-styles]");
    if (link !== null && link !== undefined && link.sheet === null) {
      link.addEventListener("load", refresh, { once: true });
    }
  }

  private async watchFonts(): Promise<void> {
    await this.hostElement.ownerDocument.fonts.ready;
    if (!this.disposed && this.active) {
      this.clearSizeCache();
      this.recalculate();
    }
  }

  private teardown(): void {
    this.active = false;
    if (this.rafId !== undefined) {
      cancelAnimationFrame(this.rafId);
      this.rafId = undefined;
    }
    this.resizeObserver?.disconnect();
    this.observedContainer = undefined;
    this.mutationObserver?.disconnect();
    this.mutationObserver = undefined;
    this.hostAttributeObserver?.disconnect();
    this.hostAttributeObserver = undefined;

    this.close();
    this.watchedElements = new WeakSet<HTMLElement>();
    this.watchedStylesheet = undefined;
    this.stylesheetUnavailable = false;
    for (const element of this.managedChildren()) {
      const slot = element.getAttribute("slot");
      if (slot === OVERFLOW_SLOT || slot === HIDDEN_SLOT) {
        element.removeAttribute("slot");
      }
    }
    this.clearSizeCache();
    this.lastOrientation = undefined;
    this.lastMode = undefined;

    const hadOverflow = this.overflowSet.size > 0;
    this.overflowSet = new Set<Element>();
    const changed = this.state !== "none" || this.count !== 0;
    this.state = "none";
    this.count = 0;
    this.measured = false;
    if (hadOverflow) {
      this.options.onItemsChange?.();
    }
    if (changed) {
      this.options.onOverflowChange?.({ overflow: "none", count: 0 });
    }
  }

  private managedChildren(): HTMLElement[] {
    const out: HTMLElement[] = [];
    for (const child of this.hostElement.children) {
      if (child instanceof HTMLElement && child.getAttribute("slot") !== TRIGGER_SLOT) {
        out.push(child);
      }
    }
    return out;
  }

  private measureTrigger(
    triggerWrapper: HTMLElement | undefined,
    orientation: OverflowOrientation,
  ): number {
    if (triggerWrapper === undefined) {
      return 0;
    }
    if (this.triggerSize !== undefined && this.triggerSize > 0) {
      return this.triggerSize;
    }
    const wasHidden = triggerWrapper.hidden;
    if (wasHidden) {
      triggerWrapper.hidden = false;
    }
    const size = sizeOf(triggerWrapper, orientation);
    if (wasHidden) {
      triggerWrapper.hidden = true;
    }
    if (size > 0) {
      this.triggerSize = size;
    }
    return size;
  }

  private measureItems(
    items: readonly HTMLElement[],
    list: HTMLElement,
    orientation: OverflowOrientation,
  ): MeasureItem[] {
    const uncachedHidden: HTMLElement[] = [];
    for (const item of items) {
      if (this.itemSizes.has(item)) {
        continue;
      }
      if (!item.hasAttribute("slot")) {
        const size = sizeOf(item, orientation);
        if (size > 0) {
          this.itemSizes.set(item, size);
        }
      } else {
        uncachedHidden.push(item);
      }
    }

    // `recalculate()` assigns final slots and `list.hidden` right after planning, so no restore pass is needed.
    if (uncachedHidden.length > 0) {
      list.hidden = false;
      for (const item of uncachedHidden) {
        item.removeAttribute("slot");
      }
      for (const item of uncachedHidden) {
        const size = sizeOf(item, orientation);
        if (size > 0) {
          this.itemSizes.set(item, size);
        }
      }
    }

    return items.map((item) => ({
      size: this.itemSizes.get(item) ?? 0,
      separator: item instanceof HTMLHRElement,
    }));
  }

  private gapOf(list: HTMLElement, orientation: OverflowOrientation): number {
    if (this.cachedGap === undefined) {
      const style = getComputedStyle(list);
      this.cachedGap = parsePixels(orientation === "vertical" ? style.rowGap : style.columnGap);
    }
    return this.cachedGap;
  }

  private availableAlong(container: HTMLElement, orientation: OverflowOrientation): number {
    const measured =
      this.observedSize ??
      sizeOf(container, orientation) - paddingAlong(getComputedStyle(container), orientation);
    if (orientation !== "vertical" || measured <= 0) {
      return measured;
    }
    // Prevent cascading collapse when `height: auto` shrinks to remaining inline items under `max-height`.
    const wrappedSelf = this.lastInlineSize > 0 && Math.abs(measured - this.lastInlineSize) <= 2;
    if (!wrappedSelf) {
      return measured;
    }
    const maxBlock = maxBlockSizeOf(container, this.hostElement);
    if (maxBlock === undefined) {
      return measured;
    }
    const padding = paddingAlong(getComputedStyle(container), orientation);
    return maxBlock - padding > measured ? maxBlock - padding : measured;
  }

  private recalculate(): void {
    const { container, list, popover, triggerSlot, triggerWrapper } = this.options.elements();
    if (container === undefined || list === undefined) {
      return;
    }
    const orientation = this.options.orientation();
    const available = this.availableAlong(container, orientation);
    if (available <= 0) {
      return;
    }
    if (!this.dirty && this.lastAvailable === available) {
      return;
    }
    this.lastAvailable = available;
    this.dirty = false;

    const items = this.managedChildren();
    const popoverOpen = popover?.matches(":popover-open") ?? false;
    const focusedIndex = hasFocusInside(this.hostElement)
      ? items.findIndex((item) => hasFocusInside(item))
      : -1;
    const focusWasOverflow =
      focusedIndex !== -1 && items[focusedIndex].getAttribute("slot") === OVERFLOW_SLOT;

    const triggerSize = this.measureTrigger(triggerWrapper, orientation);
    const measuredItems = this.measureItems(items, list, orientation);
    const gap = this.gapOf(list, orientation);
    const plan = computeOverflowPlan(
      measuredItems,
      available,
      triggerSize,
      gap,
      this.options.mode(),
    );

    const focusedBucket = focusedIndex === -1 ? undefined : plan.buckets[focusedIndex];
    const focusMovingToOverflow =
      focusedIndex !== -1 && !popoverOpen && !focusWasOverflow && focusedBucket !== "inline";
    const focusMovingToInline =
      focusedIndex !== -1 && popoverOpen && focusWasOverflow && focusedBucket === "inline";

    const nextOverflow = new Set<Element>();
    for (let i = 0; i < items.length; i += 1) {
      const element = items[i];
      const bucket = plan.buckets[i];
      if (bucket === "inline") {
        if (element.hasAttribute("slot")) {
          element.removeAttribute("slot");
        }
      } else {
        const target = bucket === "overflow" ? OVERFLOW_SLOT : HIDDEN_SLOT;
        if (element.getAttribute("slot") !== target) {
          element.setAttribute("slot", target);
        }
        if (bucket === "overflow") {
          nextOverflow.add(element);
        }
      }
    }

    // Apply immediately so the same frame reflects the slot distribution without a flash.
    const triggerHidden = plan.state === "none";
    if (triggerWrapper !== undefined && triggerWrapper.hidden !== triggerHidden) {
      triggerWrapper.hidden = triggerHidden;
    }
    const listHidden = plan.state === "all";
    if (list.hidden !== listHidden) {
      list.hidden = listHidden;
    }
    this.lastInlineSize = plan.inlineSize;

    if (popoverOpen && (plan.state === "none" || focusMovingToInline)) {
      popover?.hidePopover();
      if (focusMovingToInline) {
        focusFirstControl(items[focusedIndex]);
      }
    } else if (focusMovingToOverflow) {
      focusFirstControl(triggerSlot?.assignedElements()[0]);
    }

    if (!setsEqual(this.overflowSet, nextOverflow)) {
      this.overflowSet = nextOverflow;
      this.options.onItemsChange?.();
    }

    const overflowChanged = this.state !== plan.state || this.count !== plan.overflowCount;
    const renderNeeded = !this.measured || overflowChanged;
    this.state = plan.state;
    this.count = plan.overflowCount;
    this.measured = true;

    if (renderNeeded) {
      this.requestUpdate();
    }
    if (overflowChanged) {
      this.options.onOverflowChange?.({ overflow: plan.state, count: plan.overflowCount });
    }
  }
}
