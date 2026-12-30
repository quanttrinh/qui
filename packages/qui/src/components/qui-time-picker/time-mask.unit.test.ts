import { describe, expect, it } from "vitest";

import { createTimeMask } from "./time-mask";

const SPACE = "\u00A0";

describe("createTimeMask", () => {
  it.each([
    ["en-US", `hh:mm${SPACE}AM`, `02:05${SPACE}PM`],
    ["en-GB", "hh:mm", "14:05"],
    ["fr-FR", "hh:mm", "14:05"],
    ["vi-VN", "hh:mm", "14:05"],
    ["fi-FI", "hh.mm", "14.05"],
    ["en-US-u-hc-h23", "hh:mm", "14:05"],
  ])("uses the format of %s", (locale, placeholder, masked) => {
    const mask = createTimeMask(locale);

    expect(mask.placeholder).toBe(placeholder);
    expect(mask.format("14:05")).toEqual({ masked, canonical: "14:05" });
    expect(mask.format(masked)).toEqual({ masked, canonical: "14:05" });
  });

  it.each(["en-US", "en-CA", "fr-CA", "ko-KR", "ar-EG", "ms-MY", "hi-IN", "da-DK"])(
    "keeps every hour in %s",
    (locale) => {
      const mask = createTimeMask(locale);
      const times = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:07`);

      expect(times.map((time) => mask.format(time).canonical)).toEqual(times);
      expect(times.map((time) => mask.unmask(mask.format(time).masked))).toEqual(times);
    },
  );

  it("drops the seconds of supplied times", () => {
    expect(createTimeMask("en-GB").format("14:05:30").canonical).toBe("14:05");
  });

  it("has no plain value until the time is complete", () => {
    expect(createTimeMask("en-GB").format("14:0").canonical).toBe("");
    expect(createTimeMask("en-US").unmask("02:05")).toBe("");
    expect(createTimeMask("en-US").format("")).toEqual({ masked: "", canonical: "" });
  });
});
