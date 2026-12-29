import { argbFromHex, Contrast, Hct } from "@material/material-color-utilities";
import { describe, expect, it } from "vitest";

import type { ColorRole, SchemeVariant } from "./color";

import { createScheme, schemeToColors } from "./color";

const SEEDS = ["#2e5b3b", "#2b4fc4", "#b4481e", "#ffd400", "#ff00aa", "#808080"];
const VARIANTS: SchemeVariant[] = ["muted", "tonalSpot", "vibrant", "neutral"];

const PAIRS: [foreground: ColorRole, background: ColorRole, ratio: number][] = [
  ["onSurface", "surface", 7],
  ["onSurface", "surfaceContainerHighest", 7],
  ["onSurfaceVariant", "surface", 4.5],
  ["onSurfaceVariant", "surfaceContainer", 4.5],
  ["onPrimary", "primary", 4.5],
  ["onPrimaryContainer", "primaryContainer", 4.5],
  ["onError", "error", 4.5],
  ["primary", "surface", 4.5],
  ["primary", "surfaceContainer", 4.5],
  ["error", "surface", 4.5],
  ["outline", "surface", 3],
  ["outline", "surfaceContainer", 3],
];

function hct(hex: string): Hct {
  return Hct.fromInt(argbFromHex(hex));
}

function contrast(foreground: string, background: string): number {
  return Contrast.ratioOfTones(hct(foreground).tone, hct(background).tone);
}

describe("schemeToColors", () => {
  it.each([false, true])("keeps contrast for any seed and variant (dark: %s)", (dark) => {
    for (const source of SEEDS) {
      for (const variant of VARIANTS) {
        const colors = schemeToColors(createScheme({ dark, source, variant }));
        for (const [foreground, background, ratio] of PAIRS) {
          expect(
            contrast(colors[foreground], colors[background]),
            `${source} ${variant} ${foreground} on ${background}`,
          ).toBeGreaterThanOrEqual(ratio);
        }
      }
    }
  });

  it.each([false, true])("puts panels above a darker page (dark: %s)", (dark) => {
    const colors = schemeToColors(createScheme({ dark }));

    expect(hct(colors.surfaceContainer).tone).toBeGreaterThan(hct(colors.surface).tone);
  });

  it("keeps the default accent and neutrals muted", () => {
    const colors = schemeToColors(createScheme({ source: "#ff0000" }));

    expect(hct(colors.primary).chroma).toBeLessThan(36);
    expect(hct(colors.surfaceContainer).chroma).toBeLessThan(6);
  });

  it.each([false, true])("raises contrast with the contrast level (dark: %s)", (dark) => {
    const standard = schemeToColors(createScheme({ dark }));
    const high = schemeToColors(createScheme({ contrast: 1, dark }));

    for (const role of ["onSurfaceVariant", "outline", "primary"] as const) {
      expect(contrast(high[role], high.surfaceContainerHighest)).toBeGreaterThan(
        contrast(standard[role], standard.surfaceContainerHighest),
      );
    }
  });
});
