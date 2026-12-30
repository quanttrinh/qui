import { afterEach, describe, expect, it, vi } from "vitest";

import type { TimeColumn } from "./time";

import { defaultTime, formatTime, parseTime, timeColumns, timeRange } from "./time";

const ALL_DAY = timeRange(undefined, undefined);

function columnsAt(time: string, options: Partial<Parameters<typeof timeColumns>[0]> = {}) {
  const base = parseTime(time) ?? 0;
  return timeColumns({ base, hasValue: true, range: ALL_DAY, minuteStep: 5, ...options });
}

function labels(column: TimeColumn | undefined, enabled = false): string[] {
  return (column?.cells ?? [])
    .filter(({ time }) => !enabled || time !== undefined)
    .map(({ label }) => label);
}

function timeOf(column: TimeColumn | undefined, label: string): string | undefined {
  return column?.cells.find((cell) => cell.label === label)?.time;
}

describe("time", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("reads plain times, with or without seconds", () => {
    expect(["00:00", "23:59", "14:30:15", "14:30:15.250"].map(parseTime)).toEqual([
      0, 1439, 870, 870,
    ]);
    expect(["24:00", "9:30", "12:60", "", undefined].map(parseTime)).toEqual(
      Array.from({ length: 5 }),
    );
    expect(formatTime(545)).toBe("09:05");
  });

  it("lists 24 hours, or 12 and the parts of the day", () => {
    const [hours, minutes, none] = columnsAt("14:32");
    expect([hours?.cells.length, minutes?.cells.length, none]).toEqual([24, 12, undefined]);
    expect(hours?.cells[14]).toEqual({ label: "14", time: "14:32", selected: true });

    const [half, , periods] = columnsAt("14:32", { dayPeriods: ["AM", "PM"] });
    expect(labels(half).slice(0, 3)).toEqual(["12", "01", "02"]);
    expect([timeOf(half, "12"), timeOf(half, "02")]).toEqual(["12:32", "14:32"]);
    expect([timeOf(periods, "AM"), timeOf(periods, "PM")]).toEqual(["02:32", "14:32"]);
  });

  it("selects nothing between the steps, and scrolls to the one before", () => {
    const [, minutes] = columnsAt("14:32");
    expect(minutes?.cells.some(({ selected }) => selected)).toBe(false);
    expect(minutes?.current).toBe(6);
    expect(columnsAt("14:30")[1]?.cells[6]?.selected).toBe(true);
    expect(columnsAt("14:30", { hasValue: false })[1]?.cells[6]?.selected).toBe(false);
  });

  it.each([
    [15, 4],
    [7, 9],
    [1, 60],
    [0, 60],
    [Number.NaN, 60],
  ])("offers every %s minutes as %s choices", (minuteStep, count) => {
    expect(columnsAt("14:30", { minuteStep })[1]?.cells.length).toBe(count);
  });

  it("offers only valid times", () => {
    const range = timeRange("09:20", "11:10");
    const [hours, minutes] = columnsAt("10:00", { range });
    expect(labels(hours, true)).toEqual(["09", "10", "11"]);
    // 9:00 is too early, so the hour gives the first valid time.
    expect(timeOf(hours, "09")).toBe("09:20");
    expect(labels(minutes, true).length).toBe(12);
    expect(labels(columnsAt("11:00", { range })[1], true)).toEqual(["00", "05", "10"]);
  });

  it("lets a range cross midnight", () => {
    const [hours] = columnsAt("23:00", { range: timeRange("22:00", "01:30") });
    expect(labels(hours, true)).toEqual(["00", "01", "22", "23"]);
  });

  it("starts at the current hour, or the closest valid time", () => {
    vi.useFakeTimers({ now: new Date(2026, 0, 1, 14, 37) });
    expect(formatTime(defaultTime(ALL_DAY))).toBe("14:00");
    expect(formatTime(defaultTime(timeRange("08:00", "12:15")))).toBe("12:15");
  });
});
