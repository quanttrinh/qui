import { describe, expect, it } from "vitest";

import { createDateMask } from "./date-mask";

describe("createDateMask", () => {
  it.each([
    ["en-US", "mm/dd/yyyy", "12/31/2026"],
    ["en-GB", "dd/mm/yyyy", "31/12/2026"],
    ["en-CA", "yyyy-mm-dd", "2026-12-31"],
    ["de-DE", "dd.mm.yyyy", "31.12.2026"],
    ["vi-VN", "dd/mm/yyyy", "31/12/2026"],
    ["hu-HU", "yyyy. mm. dd", "2026. 12. 31"],
    ["th-TH", "dd/mm/yyyy", "31/12/2026"],
  ])("uses the order and separator of %s", (locale, placeholder, masked) => {
    const mask = createDateMask(locale);

    expect(mask.placeholder).toBe(placeholder);
    expect(mask.format("2026-12-31")).toEqual({ masked, canonical: "2026-12-31" });
    expect(mask.format(masked)).toEqual({ masked, canonical: "2026-12-31" });
  });

  it("keeps partial and impossible dates as typed, without a plain value", () => {
    const mask = createDateMask("en-GB");

    expect(mask.format("31/1")).toEqual({ masked: "31/1", canonical: "" });
    expect(mask.format("31/02/2026")).toEqual({ masked: "31/02/2026", canonical: "" });
    expect(mask.format("29/02/2028").canonical).toBe("2028-02-29");
    expect(mask.format("")).toEqual({ masked: "", canonical: "" });
  });
});
