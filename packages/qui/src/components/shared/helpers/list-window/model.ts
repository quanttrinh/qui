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

function normalizeEstimate(estimate: number): number {
  return Number.isFinite(estimate) ? Math.max(1, estimate) : 1;
}

/**
 * The sizing engine for virtualized lists. It keeps measured row sizes in a
 * prefix sum, rebuilt on the first read after a change, and turns them into a
 * `ListWindow`.
 */
export class ListMetrics {
  private count = 0;
  private estimate: number;
  /** Measured sizes by row index; unmeasured rows are `undefined`. */
  private readonly measured: (number | undefined)[] = [];
  /** Start offset of each row plus the total size; unset when out of date. */
  private cachedOffsets?: readonly number[];

  constructor({ estimate }: ListMetricsOptions) {
    this.estimate = normalizeEstimate(estimate);
  }

  /** Updates the fallback size for unmeasured rows. */
  setEstimate(estimate: number): void {
    const next = normalizeEstimate(estimate);
    if (next !== this.estimate) {
      this.estimate = next;
      this.cachedOffsets = undefined;
    }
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
    const changed = next !== this.sizeOf(index);
    this.measured[index] = next;
    if (changed) {
      this.cachedOffsets = undefined;
    }
    return changed;
  }

  /** The scroll offset needed to reveal `index`, if it is not fully visible. */
  reveal({ index, scrollOffset, viewportSize }: ListRevealOptions): number | undefined {
    if (this.count === 0) {
      return undefined;
    }
    const clamped = Math.min(Math.max(index, 0), this.count - 1);
    const top = this.offsets[clamped];
    const bottom = this.offsets[clamped + 1];
    if (top < scrollOffset) {
      return top;
    }
    return bottom > scrollOffset + viewportSize ? Math.max(0, bottom - viewportSize) : undefined;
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
      offset: this.offsets[start],
      totalSize: this.offsets[this.count],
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
    const next = this.firstOffset((top) => top > offset);
    const first = Math.min(this.count, next) - 1;
    const end = this.firstOffset((top) => top >= offset + viewport);
    const extra = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 0;
    return { start: Math.max(0, first - extra), end: Math.min(this.count, end + extra) };
  }

  private setTotal(total: number): void {
    if (total === this.count) {
      return;
    }
    this.measured.length = total;
    this.count = total;
    this.cachedOffsets = undefined;
  }

  private sizeOf(index: number): number {
    return this.measured[index] ?? this.estimate;
  }

  private get offsets(): readonly number[] {
    if (this.cachedOffsets === undefined) {
      const offsets = [0];
      for (let index = 0; index < this.count; index += 1) {
        offsets.push(offsets[index] + this.sizeOf(index));
      }
      this.cachedOffsets = offsets;
    }
    return this.cachedOffsets;
  }

  /** Binary search for the first offset that matches, or the offset count if none does. */
  private firstOffset(matches: (offset: number) => boolean): number {
    const { offsets } = this;
    let low = 0;
    let high = offsets.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (matches(offsets[middle])) {
        high = middle;
      } else {
        low = middle + 1;
      }
    }
    return low;
  }
}

interface ScrollIndexOptions {
  viewport: HTMLElement | undefined;
  index: number;
  metrics: ListMetrics;
  onScrollTo: (top: number) => void;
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
    onScrollTo(next);
  }
}
