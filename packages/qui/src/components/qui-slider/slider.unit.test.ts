import { describe, expect, it } from "vitest";

import {
  clampSliderValue,
  formatSliderPercent,
  formatSliderValue,
  sliderBounds,
  sliderPercent,
} from "./slider";

describe("slider math", () => {
  it("normalizes bounds and swaps reversed limits", () => {
    expect(sliderBounds(0, 100, 1)).toEqual({ min: 0, max: 100, step: 1 });
    expect(sliderBounds(10, -10, 0)).toEqual({ min: -10, max: 10, step: 1 });
    expect(sliderBounds(Number.NaN, Number.POSITIVE_INFINITY, -2)).toEqual({
      min: 0,
      max: 0,
      step: 1,
    });
  });

  it("clamps and snaps values to the step", () => {
    const bounds = sliderBounds(0, 10, 3);
    expect(clampSliderValue(-5, bounds)).toBe(0);
    expect(clampSliderValue(4, bounds)).toBe(3);
    expect(clampSliderValue(5, bounds)).toBe(6);
    expect(clampSliderValue(20, bounds)).toBe(9);
    expect(clampSliderValue(Number.NaN, bounds)).toBe(0);
  });

  it("removes floating-point noise from decimal steps", () => {
    const bounds = sliderBounds(0, 1, 0.1);
    expect(clampSliderValue(0.30000000000000004, bounds)).toBe(0.3);
    expect(formatSliderValue(clampSliderValue(0.7, bounds))).toBe("0.7");
  });

  it("maps values to percentages and handles an empty range", () => {
    const bounds = sliderBounds(-60, 6, 1);
    expect(sliderPercent(-60, bounds)).toBe(0);
    expect(sliderPercent(6, bounds)).toBe(100);
    expect(sliderPercent(0, sliderBounds(5, 5, 1))).toBe(0);
    expect(formatSliderPercent(33.333333)).toBe("33.3333");
    expect(formatSliderPercent(120)).toBe("100");
  });
});
