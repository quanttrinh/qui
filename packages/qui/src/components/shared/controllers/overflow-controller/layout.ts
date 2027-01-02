export type OverflowMode = "partial" | "all";
export type OverflowOrientation = "horizontal" | "vertical";
export type OverflowState = "none" | "partial" | "all";

export interface OverflowChangeDetails {
  overflow: OverflowState;
  count: number;
}

export interface MeasureItem {
  readonly size: number;
  readonly separator: boolean;
}

type SlotBucket = "inline" | "overflow" | "hidden";

export interface OverflowPlan {
  readonly state: OverflowState;
  readonly overflowCount: number;
  readonly buckets: readonly SlotBucket[];
  readonly inlineSize: number;
}

/** Subpixel rounding tolerance so fractional layout widths do not flip items. */
const EPSILON = 0.5;

/** Marks leading, trailing, and consecutive separators inside `[start, end)` as hidden and returns total size. */
function normalizeGroup(
  items: readonly MeasureItem[],
  buckets: SlotBucket[],
  start: number,
  end: number,
  gap: number,
  bucket: "inline" | "overflow",
): number {
  let kept = 0;
  let size = 0;
  let hasAction = false;
  let pendingSeparator = -1;

  for (let i = start; i < end; i += 1) {
    if (items[i].separator) {
      if (hasAction && pendingSeparator === -1) {
        pendingSeparator = i;
      } else {
        buckets[i] = "hidden";
      }
      continue;
    }
    if (pendingSeparator !== -1) {
      buckets[pendingSeparator] = bucket;
      size += items[pendingSeparator].size;
      kept += 1;
      pendingSeparator = -1;
    }
    buckets[i] = bucket;
    size += items[i].size;
    kept += 1;
    hasAction = true;
  }

  if (pendingSeparator !== -1) {
    buckets[pendingSeparator] = "hidden";
  }

  return kept > 1 ? size + (kept - 1) * gap : size;
}

/** Decides which items remain inline, move into the overflow popover, or are hidden as boundary separators. */
export function computeOverflowPlan(
  items: readonly MeasureItem[],
  availableSize: number,
  triggerSize: number,
  gap: number,
  mode: OverflowMode,
): OverflowPlan {
  const { length } = items;
  const buckets: SlotBucket[] = Array.from({ length }, () => "hidden");
  let totalActions = 0;
  for (const item of items) {
    if (!item.separator) {
      totalActions += 1;
    }
  }
  if (totalActions === 0) {
    return { state: "none", overflowCount: 0, buckets, inlineSize: 0 };
  }

  // Pass 1: check whether all items fit without reserving space for the trigger.
  const fullSize = normalizeGroup(items, buckets, 0, length, gap, "inline");
  if (fullSize <= availableSize + EPSILON) {
    return { state: "none", overflowCount: 0, buckets, inlineSize: fullSize };
  }

  // Pass 2: all-or-nothing collapse moves everything into the popover at once.
  if (mode === "all") {
    normalizeGroup(items, buckets, 0, length, gap, "overflow");
    return { state: "all", overflowCount: totalActions, buckets, inlineSize: triggerSize };
  }

  // Pass 2: partial overflow keeps the longest prefix that fits alongside the trigger.
  const budget = availableSize - triggerSize - gap + EPSILON;
  let used = 0;
  let keptActions = 0;
  let lastValidInlineEnd = -1;
  let pendingSepSize = -1;

  for (let i = 0; i < length; i += 1) {
    const item = items[i];
    if (item.separator) {
      if (keptActions > 0 && pendingSepSize === -1) {
        pendingSepSize = item.size;
      }
      continue;
    }
    const addition =
      (keptActions === 0 ? 0 : gap) +
      (pendingSepSize === -1 ? 0 : pendingSepSize + gap) +
      item.size;
    if (used + addition <= budget) {
      used += addition;
      keptActions += 1;
      lastValidInlineEnd = i;
      pendingSepSize = -1;
    } else {
      break;
    }
  }

  if (keptActions === 0) {
    normalizeGroup(items, buckets, 0, length, gap, "overflow");
    return { state: "all", overflowCount: totalActions, buckets, inlineSize: triggerSize };
  }

  buckets.fill("hidden");
  normalizeGroup(items, buckets, 0, lastValidInlineEnd + 1, gap, "inline");
  normalizeGroup(items, buckets, lastValidInlineEnd + 1, length, gap, "overflow");
  return {
    state: "partial",
    overflowCount: totalActions - keptActions,
    buckets,
    inlineSize: used + gap + triggerSize,
  };
}
