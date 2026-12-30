import { describe, expect, it, vi } from "vitest";

import { perLocale } from ".";

describe("perLocale", () => {
  it("creates each locale's value once", () => {
    const create = vi.fn((locale: string) => ({ locale }));
    const values = new Map<string, { locale: string }>();
    const lookup = (locale: string): { locale: string } => perLocale(values, locale, create);

    expect(lookup("vi")).toBe(lookup("vi"));
    expect(lookup("en")).toEqual({ locale: "en" });
    expect(create).toHaveBeenCalledTimes(2);
  });
});
