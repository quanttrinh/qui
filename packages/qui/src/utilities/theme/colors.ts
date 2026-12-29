import type { ColorRole } from "./color-roles.js";

/** `lch()` lightness decides contrast, so it is fixed. `--qui-seed` supplies the hue, and grey seeds stay grey. */
function seeded(lightness: number, chroma: number, hue = "h"): string {
  return `lch(from var(--qui-seed) ${lightness} min(c * 3, ${chroma}) ${hue})`;
}

function scheme(light: string, dark: string): string {
  return light === dark ? light : `light-dark(${light}, ${dark})`;
}

function accent(light: number, dark: number, chroma: number, hue?: string): string {
  return scheme(seeded(light, chroma, hue), seeded(dark, chroma, hue));
}

const TERTIARY = "calc(h + 60)";

/** The Fitted Panel colors from DESIGN.md as CSS, for light and dark. */
export const themeColors: Record<ColorRole, string> = {
  primary: accent(34.8, 77.8, 30),
  onPrimary: scheme("#fff", seeded(12.3, 13)),
  primaryContainer: accent(84.4, 31.1, 17.5),
  onPrimaryContainer: accent(19.5, 92.3, 16),
  inversePrimary: accent(80, 40, 30),
  secondary: accent(40, 80, 13.5),
  onSecondary: scheme("#fff", seeded(20, 13.5)),
  secondaryContainer: accent(90, 30, 13.5),
  onSecondaryContainer: accent(30, 90, 13.5),
  tertiary: accent(40, 80, 20, TERTIARY),
  onTertiary: scheme("#fff", seeded(20, 20, TERTIARY)),
  tertiaryContainer: accent(90, 30, 20, TERTIARY),
  onTertiaryContainer: accent(30, 90, 20, TERTIARY),
  error: scheme("#b02b28", "#ed9b93"),
  onError: scheme("#fff", "#2b0202"),
  errorContainer: scheme("#ffdad6", "#713530"),
  onErrorContainer: scheme("#8f0f14", "#ffdad6"),
  background: scheme("#e9e9e9", "#1e1e1e"),
  onBackground: scheme("#1f1f1f", "#eee"),
  surface: scheme("#e9e9e9", "#1e1e1e"),
  onSurface: scheme("#1f1f1f", "#eee"),
  surfaceVariant: scheme("#dadada", "#414141"),
  onSurfaceVariant: scheme("#4e4e4e", "#bbb"),
  surfaceTint: accent(40, 80, 30),
  inverseSurface: scheme("#303030", "#e2e2e2"),
  inverseOnSurface: scheme("#f1f1f1", "#303030"),
  outline: scheme("#6e6e6e", "#8c8c8c"),
  outlineVariant: scheme("#cacaca", "#4e4e4e"),
  scrim: "#000",
  shadow: "#000",
  surfaceDim: scheme("#dadada", "#191919"),
  surfaceBright: scheme("#fafafa", "#424242"),
  surfaceContainerLowest: scheme("#fff", "#111"),
  surfaceContainerLow: scheme("#f2f2f2", "#262626"),
  surfaceContainer: scheme("#fafafa", "#2c2c2c"),
  surfaceContainerHigh: scheme("#e9e9e9", "#373737"),
  surfaceContainerHighest: scheme("#dadada", "#414141"),
  primaryFixed: seeded(90, 25),
  primaryFixedDim: seeded(80, 30),
  onPrimaryFixed: seeded(10, 20),
  onPrimaryFixedVariant: seeded(30, 30),
  secondaryFixed: seeded(90, 13.5),
  secondaryFixedDim: seeded(80, 13.5),
  onSecondaryFixed: seeded(10, 13.5),
  onSecondaryFixedVariant: seeded(30, 13.5),
  tertiaryFixed: seeded(90, 20, TERTIARY),
  tertiaryFixedDim: seeded(80, 20, TERTIARY),
  onTertiaryFixed: seeded(10, 16, TERTIARY),
  onTertiaryFixedVariant: seeded(30, 20, TERTIARY),
};
