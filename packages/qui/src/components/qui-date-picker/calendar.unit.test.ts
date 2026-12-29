import { describe, expect, it } from "vitest";

import {
  addMonths,
  calendarFormat,
  clampDate,
  dateRange,
  isRealDate,
  monthWeeks,
  moveCursor,
  overlaps,
} from "./calendar";

describe("calendar", () => {
  it("knows leap years", () => {
    expect(["2024-02-29", "2023-02-29", "2000-02-29", "1900-02-29", ""].map(isRealDate)).toEqual([
      true,
      false,
      true,
      false,
      false,
    ]);
  });

  it("keeps the day when moving by months, or uses the last one", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2024-02-29", 12)).toBe("2025-02-28");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
  });

  it("starts weeks on the locale's first day", () => {
    expect(calendarFormat("en-US").weekdays[0]?.long).toBe("Sunday");
    expect(calendarFormat("en-GB").weekdays[0]?.long).toBe("Monday");
    expect(calendarFormat("en-US", 1).weekdays[0]?.long).toBe("Monday");
    expect(calendarFormat("en-GB", 0).weekdays[0]?.long).toBe("Sunday");
    expect(calendarFormat("en-GB", 9).weekdays[0]?.long).toBe("Monday");
    expect(monthWeeks("2026-03-10", 0)[0]?.[0]).toBe("2026-03-01");
    expect(monthWeeks("2026-03-10", 1)[0]?.[6]).toBe("2026-03-01");
  });

  it.each([
    ["2026-02-10", "2026-02-01", "2026-03-14"],
    ["2026-08-10", "2026-07-26", "2026-09-05"],
    ["2026-12-10", "2026-11-29", "2027-01-09"],
  ])("fills six weeks around %s with neighboring days", (date, first, last) => {
    const days = monthWeeks(date, 0).flat();
    expect([days.length, new Set(days).size]).toEqual([42, 42]);
    expect([days[0], days.at(-1)]).toEqual([first, last]);
  });

  it("stops after the last supported day", () => {
    const days = monthWeeks("9999-12-01", 0).flat();
    expect(days.filter((day) => day === "9999-12-31").length).toBe(1);
    expect(days.at(-1)).toBeUndefined();
  });

  it.each([
    ["ArrowLeft", "2026-04-30"],
    ["ArrowDown", "2026-08-31"],
    ["Home", "2026-01-31"],
    ["End", "2026-12-31"],
    ["PageUp", "2025-05-31"],
    ["Enter", undefined],
  ])("moves by months with %s", (key, expected) => {
    expect(
      moveCursor("2026-05-31", { key, rtl: false, shift: false }, { firstDay: 0, view: "months" }),
    ).toBe(expected);
  });

  it("limits dates and pages to the range", () => {
    const range = dateRange("2026-03-05", "not a date");
    expect(clampDate("2026-01-01", range)).toBe("2026-03-05");
    expect(clampDate("9999-12-31", range)).toBe("9999-12-31");
    expect([overlaps("2026-02", range), overlaps("2026-03", range)]).toEqual([false, true]);
  });
});
