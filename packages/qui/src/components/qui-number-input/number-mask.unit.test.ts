import { maskitoTransform } from "@maskito/core";
import { describe, expect, it, vi } from "vitest";

import {
  createNumberMask,
  formatNumber,
  numberParams,
  numberValidity,
  parseNumber,
  plainNumber,
  stepAvailability,
  stepNumber,
} from "./number-mask";

const english = numberParams({ allowNegative: true, decimal: true, locale: "en-US" });
const german = numberParams({ allowNegative: true, decimal: true, locale: "de-DE" });
const integer = numberParams({ allowNegative: false, decimal: false, locale: "en-US" });

describe("createNumberMask", () => {
  it("does not look up the locale again for each edit", () => {
    const { format, unmask } = createNumberMask(german);
    const lookup = vi.spyOn(Intl, "NumberFormat");
    expect(format("1234.5").masked).toBe("1.234,5");
    expect(unmask("1.234,5")).toBe("1234.5");
    expect(lookup).not.toHaveBeenCalled();
    lookup.mockRestore();
  });

  it("groups digits with the locale separators", () => {
    expect(maskitoTransform("1234.5", createNumberMask(english).options)).toBe("1,234.5");
    expect(maskitoTransform("1234,5", createNumberMask(german).options)).toBe("1.234,5");
  });

  it("rejects the minus sign and decimals when they are not allowed", () => {
    expect(maskitoTransform("-12", createNumberMask(integer).options)).toBe("12");
    expect(maskitoTransform("1.5", createNumberMask(integer).options)).toBe("1");
  });

  it("falls back to the default locale for an invalid tag", () => {
    const options = { allowNegative: true, decimal: true };
    const invalid = numberParams({ ...options, locale: "not a locale" });
    expect(formatNumber(1234.5, invalid)).toBe(formatNumber(1234.5, numberParams(options)));
  });
});

describe("number helpers", () => {
  it("parses, formats, and extracts plain numbers", () => {
    expect(parseNumber("1,234.5", english)).toBe(1234.5);
    expect(parseNumber("1.234,5", german)).toBe(1234.5);
    expect(parseNumber("-", english)).toBe(Number.NaN);
    expect(formatNumber(0.1 + 0.2, english)).toBe("0.3");
    expect(formatNumber(1234.5, german)).toBe("1.234,5");
    expect(plainNumber("1.234,5", german)).toBe("1234.5");
    expect(plainNumber("-", german)).toBe("");
  });

  it("reports range, step, and bad input validity", () => {
    expect(numberValidity("5", { min: 1, max: 3 }, english).flags.rangeOverflow).toBe(true);
    expect(numberValidity("0", { min: 1, max: 3 }, english).flags.rangeUnderflow).toBe(true);
    expect(numberValidity("1.5", { step: 1 }, english).flags.stepMismatch).toBe(true);
    expect(numberValidity("0", { min: 1, step: 1 }, english).message).toContain(
      "greater than or equal",
    );
    expect(numberValidity("-", {}, english).flags.badInput).toBe(true);
    expect(numberValidity("2", { min: 1, max: 3, step: 1 }, english).flags).toEqual({});
  });

  it("allows partial numbers while editing", () => {
    expect(numberValidity("-", {}, english, { allowPartial: true }).flags).toEqual({});
  });

  it("steps within bounds and respects step any", () => {
    expect(stepNumber(1.5, 1, {})).toBe(2.5);
    expect(stepNumber(1.5, 1, { step: 1 })).toBe(2);
    expect(stepNumber(3, 1, { min: 1, max: 3, step: 1 })).toBe(3);
    expect(stepAvailability("3", { max: 3 }, english)).toEqual({
      canIncrement: false,
      canDecrement: true,
    });
  });
});
