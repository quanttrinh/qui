import { describe, expect, it } from "vitest";

import { computeOverflowPlan, type MeasureItem } from "./layout";

const item = (size: number): MeasureItem => ({ size, separator: false });
const sep = (size = 9): MeasureItem => ({ size, separator: true });

describe("computeOverflowPlan", () => {
  it("handles empty and separator-only lists", () => {
    expect(computeOverflowPlan([], 300, 40, 8, "partial")).toEqual({
      state: "none",
      overflowCount: 0,
      buckets: [],
      inlineSize: 0,
    });
    expect(computeOverflowPlan([sep(), sep()], 300, 40, 8, "partial")).toEqual({
      state: "none",
      overflowCount: 0,
      buckets: ["hidden", "hidden"],
      inlineSize: 0,
    });
  });

  it("keeps all items inline when they fit, including subpixel tolerance", () => {
    const items = [item(100), item(100), item(100)];
    // Exact width: 300 + 2 * 8 = 316
    expect(computeOverflowPlan(items, 316, 40, 8, "partial")).toMatchObject({
      state: "none",
      overflowCount: 0,
      buckets: ["inline", "inline", "inline"],
    });
    expect(computeOverflowPlan(items, 315.6, 40, 8, "partial")).toMatchObject({
      state: "none",
      overflowCount: 0,
      buckets: ["inline", "inline", "inline"],
    });
  });

  it("keeps the last item inline without showing the trigger when all items fit", () => {
    // Items fit in 208px; items + trigger would need 256px.
    const items = [item(100), item(100)];
    expect(computeOverflowPlan(items, 210, 40, 8, "partial")).toMatchObject({
      state: "none",
      overflowCount: 0,
      buckets: ["inline", "inline"],
    });
  });

  it("overflows trailing items partially and degrades to all when none fit", () => {
    const items = [item(80), item(80), item(80), item(80)];
    // Budget for inline with trigger=40, gap=8: 250 - 40 - 8 = 202. Two items = 168; three = 256.
    expect(computeOverflowPlan(items, 250, 40, 8, "partial")).toMatchObject({
      state: "partial",
      overflowCount: 2,
      buckets: ["inline", "inline", "overflow", "overflow"],
    });
    // One item + trigger + gap = 80 + 40 + 8 = 128 > 120.
    expect(computeOverflowPlan(items, 120, 40, 8, "partial")).toMatchObject({
      state: "all",
      overflowCount: 4,
      buckets: ["overflow", "overflow", "overflow", "overflow"],
    });
  });

  it("collapses every item at once in all mode", () => {
    const items = [item(80), item(80), item(80)];
    expect(computeOverflowPlan(items, 256, 40, 8, "all")).toMatchObject({
      state: "none",
      overflowCount: 0,
      buckets: ["inline", "inline", "inline"],
    });
    expect(computeOverflowPlan(items, 255, 40, 8, "all")).toMatchObject({
      state: "all",
      overflowCount: 3,
      buckets: ["overflow", "overflow", "overflow"],
    });
  });

  it("prunes leading, trailing, consecutive, and boundary separators", () => {
    const messy = [sep(), item(60), sep(), sep(), item(60), sep()];
    expect(computeOverflowPlan(messy, 400, 40, 8, "partial")).toMatchObject({
      state: "none",
      overflowCount: 0,
      buckets: ["hidden", "inline", "inline", "hidden", "inline", "hidden"],
    });

    const groups = [item(60), sep(10), item(60), sep(10), item(60), sep(10), item(60)];
    // Budget for inline with trigger=40, gap=8: 210 - 40 - 8 = 162.
    // First two items + internal sep = 60 + 8 + 10 + 8 + 60 = 146 <= 162. Boundary sep is hidden.
    expect(computeOverflowPlan(groups, 210, 40, 8, "partial")).toMatchObject({
      state: "partial",
      overflowCount: 2,
      buckets: ["inline", "inline", "inline", "hidden", "overflow", "overflow", "overflow"],
    });

    // In all mode, internal separators stay inside the overflow popover.
    expect(computeOverflowPlan(groups, 210, 40, 8, "all")).toMatchObject({
      state: "all",
      overflowCount: 4,
      buckets: ["overflow", "overflow", "overflow", "overflow", "overflow", "overflow", "overflow"],
    });
  });
});
