import { Build } from "@stencil/core";

import type { OptionItem } from "../../../helpers/option/option";
import type { ReactiveControllerHost } from "../../reactive-controller";

import { ReactiveControllerBase } from "../../reactive-controller";

/** DOM-specific half of an option source. Kept outside shared code. */
export interface OptionSourceAdapter {
  observerInit: MutationObserverInit;
  read: (host: HTMLElement) => OptionItem[];
}

interface OptionSourceControllerOptions {
  getItems: () => readonly OptionItem[] | undefined;
  adapter: OptionSourceAdapter;
  onInvalidate?: () => void;
}

/** Reads options from `items` or the DOM, and follows DOM changes with a MutationObserver. */
export class OptionSourceController extends ReactiveControllerBase {
  private readonly options: OptionSourceControllerOptions;
  private dirty = true;
  private cached: OptionItem[] = [];
  private observer?: MutationObserver;

  constructor(host: ReactiveControllerHost, options: OptionSourceControllerOptions) {
    super(host);
    this.options = options;
  }

  get items(): readonly OptionItem[] {
    const items = this.options.getItems();
    if (items !== undefined) {
      return items;
    }
    if (this.dirty) {
      this.cached = this.options.adapter.read(this.hostElement);
      this.dirty = false;
    }
    return this.cached;
  }

  invalidate(): void {
    this.dirty = true;
  }

  hostConnected(): void {
    this.dirty = true;
    this.observe();
  }

  hostDidLoad(): void {
    this.observe();
  }

  hostDisconnected(): void {
    this.observer?.disconnect();
    this.observer = undefined;
  }

  private observe(): void {
    if (this.observer !== undefined || !Build.isBrowser) {
      return;
    }
    this.observer = new MutationObserver(this.handleMutation);
    this.observer.observe(this.hostElement, this.options.adapter.observerInit);
  }

  /** Slotted row content also mutates the host, so only a change to the options counts. */
  private readonly handleMutation = (): void => {
    this.dirty = true;
    if (this.options.getItems() !== undefined) {
      return;
    }
    const previous = JSON.stringify(this.cached);
    if (JSON.stringify(this.items) !== previous) {
      this.options.onInvalidate?.();
      this.requestUpdate();
    }
  };
}
