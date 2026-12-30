import { Build } from "@stencil/core";

import type { ListWindow } from "../../helpers/list-window/model";
import type { ReactiveControllerHost } from "../reactive-controller";

import { ListMetrics, scrollIndexIntoView } from "../../helpers/list-window/model";
import { ReactiveControllerBase } from "../reactive-controller";

/** Extra rows rendered above and below the visible window. */
const OVERSCAN = 6;
/** Row height in pixels until a row is measured. */
const ESTIMATED_SIZE = 38;

interface ListWindowControllerOptions {
  fallbackViewportSize: number;
}

/** List virtualization: measured sizes, scroll offset, viewport, and reveal. */
export class ListWindowController extends ReactiveControllerBase {
  private readonly options: ListWindowControllerOptions;
  private readonly metrics = new ListMetrics({ estimate: ESTIMATED_SIZE });
  private offset = 0;
  private viewport?: HTMLElement;
  private resizeObserver?: ResizeObserver;
  private observedRows = new WeakSet<Element>();
  private viewportHeight = 0;

  constructor(host: ReactiveControllerHost, options: ListWindowControllerOptions) {
    super(host);
    this.options = options;
  }

  getList<TItem>(items: readonly TItem[]): ListWindow<TItem> {
    return this.metrics.window({
      items,
      viewportSize: this.viewportHeight,
      fallbackViewportSize: this.options.fallbackViewportSize,
      scrollOffset: this.offset,
      overscan: OVERSCAN,
    });
  }

  setViewport(element: HTMLElement | undefined): void {
    if (element === this.viewport) {
      return;
    }
    this.stopObserving();
    this.viewport = element;
    this.viewportHeight = 0;
    this.observe();
  }

  hostConnected(): void {
    if (this.viewport !== undefined) {
      this.offset = this.viewport.scrollTop;
      this.observe();
      this.requestUpdate();
    }
  }

  /** Observes the viewport and any new rows; the observer reports their first size too. */
  private observe(): void {
    const { viewport } = this;
    if (!Build.isBrowser || viewport === undefined) {
      return;
    }
    if (this.resizeObserver === undefined) {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(viewport);
    }
    for (const row of viewport.querySelectorAll('[role="option"]')) {
      if (!this.observedRows.has(row)) {
        this.observedRows.add(row);
        this.resizeObserver.observe(row);
      }
    }
  }

  private stopObserving(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    this.observedRows = new WeakSet();
  }

  private readonly handleResize = (entries: readonly ResizeObserverEntry[]): void => {
    let changed = false;
    for (const { borderBoxSize, target } of entries) {
      const [{ blockSize }] = borderBoxSize;
      if (target === this.viewport) {
        changed ||= blockSize !== this.viewportHeight;
        this.viewportHeight = blockSize;
      } else if (!target.isConnected) {
        this.resizeObserver?.unobserve(target);
      } else if (blockSize > 0 && target instanceof HTMLElement) {
        changed = this.metrics.setSize(Number(target.dataset.index), blockSize) || changed;
      }
    }
    if (changed) {
      this.requestUpdate();
    }
  };

  scrollToStart(): void {
    const changed = this.offset !== 0 || (this.viewport?.scrollTop ?? 0) !== 0;
    this.offset = 0;
    if (this.viewport !== undefined) {
      this.viewport.scrollTop = 0;
    }
    if (changed) {
      this.requestUpdate();
    }
  }

  revealIndex(index: number): void {
    if (index < 0) {
      return;
    }
    scrollIndexIntoView({
      viewport: this.viewport,
      index,
      metrics: this.metrics,
      onScrollTo: (top) => {
        this.offset = top;
        this.requestUpdate();
      },
    });
  }

  handleScroll(): void {
    const { viewport } = this;
    if (viewport !== undefined && viewport.scrollTop !== this.offset) {
      this.offset = viewport.scrollTop;
      this.requestUpdate();
    }
  }

  hostDidRender(): void {
    this.observe();
  }

  hostDisconnected(): void {
    this.stopObserving();
  }
}
