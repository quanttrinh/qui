import type { OptionItem } from "../../../helpers/option/option";
import type { ReactiveControllerHost } from "../../reactive-controller";

import { moveIndex } from "../../../helpers/roving-focus";
import { ReactiveControllerBase } from "../../reactive-controller";

interface OptionListNavigationControllerOptions<TItem extends OptionItem> {
  getItems: () => readonly TItem[];
  /** Selected values; the first enabled one is active when the list opens. */
  getSelected: () => readonly string[];
  /** The controlled open state. */
  getOpen?: () => boolean | undefined;
  /** The initial open state for an uncontrolled list. */
  getDefaultOpen?: () => boolean;
  isDisabled: () => boolean;
  isReadOnly: () => boolean;
  isLooping: () => boolean;
  /** Reports a user's request to open or close, or a change of the open prop. */
  onOpenChange?: (open: boolean, reason: string) => void;
  /** Called once the list is no longer open. */
  onHide?: () => void;
  /** Called when the active item changes, with its index in `getItems()`. */
  onReveal: (index: number) => void;
}

interface ListCommandOptions {
  event: KeyboardEvent;
}

/** Open state, active item, and keyboard navigation for a OptionList. */
export class OptionListNavigationController<
  TItem extends OptionItem,
> extends ReactiveControllerBase {
  private readonly options: OptionListNavigationControllerOptions<TItem>;
  /** What the user last asked for; ignored while the open prop is set. */
  private openState = false;
  /** The open state the active item was last resolved for. */
  private shown = false;
  /** The open state last passed to `onOpenChange`. */
  private announced = false;
  private active?: string;
  private revealed?: string;

  constructor(host: ReactiveControllerHost, options: OptionListNavigationControllerOptions<TItem>) {
    super(host);
    this.options = options;
  }

  /** The open prop when set, otherwise the internal state. */
  get open(): boolean {
    const controlled = this.options.getOpen?.();
    return controlled == null ? this.openState : controlled && this.isEnabled;
  }

  get activeValue(): string | undefined {
    return this.active;
  }

  /** Index of the active item in `getItems()`, or `-1` when closed or unset. */
  get activeIndex(): number {
    return this.open && this.active !== undefined
      ? this.options.getItems().findIndex((item) => item.value === this.active)
      : -1;
  }

  hostWillLoad(): void {
    this.openState = this.isEnabled && (this.options.getDefaultOpen?.() ?? false);
    this.sync("initial");
  }

  hostWillRender(): void {
    this.sync("prop");
  }

  setActive(value: string | undefined): void {
    if (this.active === value) {
      return;
    }
    this.active = value;
    this.requestUpdate();
  }

  openMenu(reason: string): void {
    if (!this.open && this.isEnabled) {
      this.request(true, reason);
    }
  }

  closeMenu(reason: string): void {
    if (this.open) {
      this.request(false, reason);
    }
  }

  toggleMenu(reason: string): void {
    if (this.open) {
      this.closeMenu(reason);
      return;
    }
    this.openMenu(reason);
  }

  move(delta: 1 | -1): void {
    const enabled = this.options.getItems().filter((item) => !item.disabled);
    if (enabled.length === 0) {
      this.setActive(undefined);
      return;
    }
    const current = enabled.findIndex((item) => item.value === this.active);
    const index = moveIndex(enabled.length, current, {
      delta,
      loop: this.options.isLooping(),
    });
    if (index === undefined) {
      return;
    }
    this.setActive(enabled[index]?.value);
  }

  edge(edge: "first" | "last"): void {
    const enabled = this.options.getItems().filter((item) => !item.disabled);
    const item = edge === "first" ? enabled[0] : enabled.at(-1);
    this.setActive(item?.value);
  }

  findByPrefix(prefix: string): TItem | undefined {
    return this.options
      .getItems()
      .find((item) => !item.disabled && item.label.toLowerCase().startsWith(prefix));
  }

  /** Handles the navigation keys shared by select and combobox. */
  handleNavigationKey({ event }: ListCommandOptions): boolean {
    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        if (this.open) {
          this.move(1);
        } else {
          this.openMenu("keyboard");
        }
        return true;
      }
      case "ArrowUp": {
        event.preventDefault();
        if (this.open) {
          this.move(-1);
        } else {
          this.openMenu("keyboard");
        }
        return true;
      }
      case "Home": {
        if (this.open) {
          event.preventDefault();
          this.edge("first");
        }
        return true;
      }
      case "End": {
        if (this.open) {
          event.preventDefault();
          this.edge("last");
        }
        return true;
      }
      default: {
        return false;
      }
    }
  }

  private get isEnabled(): boolean {
    return !this.options.isDisabled() && !this.options.isReadOnly();
  }

  /** Announces a user action. It only takes effect while the open prop is unset. */
  private request(open: boolean, reason: string): void {
    this.openState = open;
    this.announce(open, reason);
    this.sync(reason);
    this.requestUpdate();
  }

  private announce(open: boolean, reason: string): void {
    this.announced = open;
    this.options.onOpenChange?.(open, reason);
  }

  /** Follows the effective open state, whether a user or the owner changed it. */
  private sync(reason: string): void {
    const { open } = this;
    this.openState = open;
    if (this.shown === open) {
      return;
    }
    this.shown = open;
    if (this.announced !== open) {
      this.announce(open, reason);
    }
    this.revealed = undefined;
    this.active = open ? this.initialActive() : undefined;
    if (!open) {
      this.options.onHide?.();
    }
  }

  private initialActive(): string | undefined {
    const enabled = this.options.getItems().filter((item) => !item.disabled);
    const selected = new Set(this.options.getSelected());
    return (enabled.find((item) => selected.has(item.value)) ?? enabled[0])?.value;
  }

  hostDidRender(): void {
    if (
      this.active !== undefined &&
      !this.options.getItems().some((item) => item.value === this.active)
    ) {
      this.active = undefined;
      this.revealed = undefined;
      this.requestUpdate();
      return;
    }
    if (!this.open || this.active === this.revealed) {
      return;
    }
    this.revealed = this.active;
    if (this.active === undefined) {
      return;
    }
    this.options.onReveal(this.activeIndex);
  }
}
