/** One rendered item with its absolute position in the source list. */
export interface ListEntry<TItem> {
  index: number;
  item: TItem;
}

/** The rendered slice of a virtualized list. */
export interface ListWindow<TItem> {
  /** Total number of source items. */
  total: number;
  /** Items inside the window. */
  entries: readonly ListEntry<TItem>[];
  /** Pixels to translate the rendered entries block. */
  offset: number;
  /** Height of the scrolling canvas. */
  totalSize: number;
}

interface ListWindowOptions<TItem> {
  items: readonly TItem[];
  /** Measured size of the scroll viewport. */
  viewportSize: number;
  /** Size used before the viewport has been measured. */
  fallbackViewportSize?: number;
  /** Current scroll offset. */
  scrollOffset?: number;
  /** Extra items rendered on each side. */
  overscan?: number;
}

interface ListRevealOptions {
  /** Index of the item to reveal. */
  index: number;
  /** Current scroll offset. */
  scrollOffset: number;
  /** Measured viewport size. */
  viewportSize: number;
  /** Space kept between the revealed item and the viewport edge. */
  padding?: number;
}

interface ListMetricsOptions {
  /** Size assumed for items that have not been measured yet. */
  estimate: number;
}

interface WindowRange {
  start: number;
  end: number;
}

interface RangeOptions {
  scrollOffset: number;
  viewportSize: number;
  fallbackViewportSize: number;
  overscan: number;
}

/**
 * The sizing engine for virtualized lists. It keeps measured row sizes in a
 * cached prefix sum and turns them into a `ListWindow`.
 */
export class ListMetrics {
  private count = 0;
  private estimate: number;
  private readonly measured = new Map<number, number>();
  private readonly offsets: number[] = [0];

  constructor({ estimate }: ListMetricsOptions) {
    this.estimate = Number.isFinite(estimate) ? Math.max(1, estimate) : 1;
    this.rebuild();
  }

  /** Updates the fallback size for unmeasured rows. */
  setEstimate(estimate: number): boolean {
    const next = Number.isFinite(estimate) ? Math.max(1, estimate) : 1;
    if (next === this.estimate) {
      return false;
    }
    this.estimate = next;
    this.rebuild();
    return true;
  }

  /**
   * Records a measured item size, e.g. from `ListSizeObserver`. Returns whether
   * any offset changed, so callers can avoid unnecessary renders.
   */
  setSize(index: number, size: number): boolean {
    if (index < 0 || index >= this.count || !Number.isFinite(size)) {
      return false;
    }
    const next = Math.max(0, size);
    const previous = this.sizeOf(index);
    if (next === previous && this.measured.has(index)) {
      return false;
    }
    this.measured.set(index, next);
    const delta = next - previous;
    if (delta === 0) {
      return false;
    }
    for (let cursor = index + 1; cursor <= this.count; cursor += 1) {
      this.offsets[cursor] = (this.offsets[cursor] ?? 0) + delta;
    }
    return true;
  }

  /** The scroll offset needed to reveal `index`, if it is not fully visible. */
  reveal({
    index,
    scrollOffset,
    viewportSize,
    padding = 0,
  }: ListRevealOptions): number | undefined {
    if (this.count === 0) {
      return undefined;
    }
    const clamped = Math.min(Math.max(index, 0), this.count - 1);
    const top = this.offsetOf(clamped);
    const bottom = this.offsetOf(clamped + 1);
    const visibleTop = scrollOffset + padding;
    const visibleBottom = scrollOffset + viewportSize - padding;
    if (top < visibleTop) {
      return Math.max(0, top - padding);
    }
    if (bottom > visibleBottom) {
      return Math.max(0, bottom + padding - viewportSize);
    }
    return undefined;
  }

  /**
   * Computes the rows to render. Updates the item count from `options.items`,
   * so callers do not need to synchronise it separately.
   */
  window<TItem>({
    items,
    viewportSize,
    fallbackViewportSize = 0,
    scrollOffset = 0,
    overscan = 0,
  }: ListWindowOptions<TItem>): ListWindow<TItem> {
    this.setTotal(items.length);
    const { start, end } = this.range({
      scrollOffset,
      viewportSize,
      fallbackViewportSize,
      overscan,
    });
    const entries: ListEntry<TItem>[] = [];
    for (let index = start; index < end; index += 1) {
      entries.push({ index, item: items[index] });
    }
    return {
      total: items.length,
      entries,
      offset: items.length === 0 ? 0 : this.offsetOf(start),
      totalSize: this.totalSize,
    };
  }

  private range({
    scrollOffset,
    viewportSize,
    fallbackViewportSize,
    overscan,
  }: RangeOptions): WindowRange {
    const viewport = viewportSize > 0 ? viewportSize : Math.max(0, fallbackViewportSize);
    const offset = Math.max(0, scrollOffset);
    const first = this.indexAt(offset);
    const end = Math.min(this.count, this.bound(offset + viewport));
    const extra = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 0;
    return { start: Math.max(0, first - extra), end: Math.min(this.count, end + extra) };
  }

  private setTotal(total: number): void {
    const next = Math.max(0, Math.floor(total));
    if (next === this.count) {
      return;
    }
    for (const index of this.measured.keys()) {
      if (index >= next) {
        this.measured.delete(index);
      }
    }
    this.count = next;
    this.rebuild();
  }

  private sizeOf(index: number): number {
    return this.measured.get(index) ?? this.estimate;
  }

  private get totalSize(): number {
    return this.offsets[this.count] ?? 0;
  }

  private offsetOf(index: number): number {
    const clamped = Math.min(Math.max(index, 0), this.count);
    return this.offsets[clamped] ?? 0;
  }

  private rebuild(): void {
    this.offsets.length = this.count + 1;
    this.offsets[0] = 0;
    for (let index = 0; index < this.count; index += 1) {
      this.offsets[index + 1] = (this.offsets[index] ?? 0) + this.sizeOf(index);
    }
  }

  private indexAt(offset: number): number {
    let low = 0;
    let high = Math.max(0, this.count - 1);
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if ((this.offsets[middle] ?? 0) <= offset) {
        low = middle;
      } else {
        high = middle - 1;
      }
    }
    return low;
  }

  /** The index after the last row that starts before `limit`. */
  private bound(limit: number): number {
    let low = 0;
    let high = this.count;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if ((this.offsets[middle] ?? 0) < limit) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    return low;
  }
}
export interface ScrollIndexOptions {
  viewport: HTMLElement | undefined;
  index: number;
  metrics: ListMetrics;
  onScrollTo: (top: number, height: number) => void;
}

/**
 * Scrolls the item at `index` into view. When the row is outside the rendered
 * window its measured offset is used to move the viewport instead.
 */
export function scrollIndexIntoView({
  viewport,
  index,
  metrics,
  onScrollTo,
}: ScrollIndexOptions): void {
  if (index < 0 || viewport === undefined) {
    return;
  }
  const row = viewport.querySelector<HTMLElement>(`[role="option"][data-index="${index}"]`);
  if (row !== null) {
    row.scrollIntoView({ block: "nearest" });
    return;
  }
  const next = metrics.reveal({
    index,
    scrollOffset: viewport.scrollTop,
    viewportSize: viewport.clientHeight,
  });
  if (next !== undefined) {
    viewport.scrollTop = next;
    onScrollTo(next, viewport.clientHeight);
  }
}
