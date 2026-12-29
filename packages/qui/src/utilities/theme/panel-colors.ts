import {
  Contrast,
  DynamicScheme,
  type Hct,
  TonalPalette,
  Variant,
} from "@material/material-color-utilities";

import type { ColorRole } from "./color-roles";

/** The contrast ratios roles reach at contrast level 1, matching MD3's own targets. */
const TEXT = 11;
const SECONDARY_TEXT = 7;
const BOUNDARY = 4.5;

type PaletteName = "errorPalette" | "neutralPalette" | "neutralVariantPalette" | "primaryPalette";

/** A role's palette, its light and dark tones, and how it reacts to a raised contrast level. */
interface RoleTone {
  readonly palette: PaletteName;
  readonly light: number;
  readonly dark: number;
  /** Multiplies the palette chroma. */
  readonly chroma?: number;
  /** The role this one is read against and the ratio it reaches at contrast level 1. */
  readonly against?: readonly [role: ColorRole, ratio: number];
}

/**
 * The Fitted Panel surfaces (see DESIGN.md). In both schemes the page is darker
 * than the panels on it, so every variant uses these tones instead of MD3's.
 */
const surfaceTones: Partial<Record<ColorRole, RoleTone>> = {
  background: { palette: "neutralPalette", light: 92.5, dark: 11.5 },
  surface: { palette: "neutralPalette", light: 92.5, dark: 11.5 },
  surfaceDim: { palette: "neutralPalette", light: 87, dark: 9 },
  surfaceBright: { palette: "neutralPalette", light: 98.3, dark: 28 },
  surfaceContainerLowest: { palette: "neutralPalette", light: 100, dark: 5 },
  surfaceContainerLow: { palette: "neutralPalette", light: 95.5, dark: 15 },
  surfaceContainer: { palette: "neutralPalette", light: 98.3, dark: 18.2 },
  surfaceContainerHigh: { palette: "neutralPalette", light: 92.5, dark: 23 },
  surfaceContainerHighest: { palette: "neutralPalette", light: 87, dark: 27.7 },
  surfaceVariant: { palette: "neutralVariantPalette", light: 87, dark: 27.7 },
  onBackground: { palette: "neutralPalette", light: 12, dark: 94, against: ["surface", TEXT] },
  onSurface: {
    palette: "neutralPalette",
    light: 12,
    dark: 94,
    against: ["surfaceContainerHighest", TEXT],
  },
  onSurfaceVariant: {
    palette: "neutralVariantPalette",
    light: 33,
    dark: 76,
    against: ["surfaceContainerHighest", SECONDARY_TEXT],
  },
  outline: {
    palette: "neutralVariantPalette",
    light: 46.6,
    dark: 58.3,
    against: ["surfaceContainerHighest", BOUNDARY],
  },
  outlineVariant: { palette: "neutralVariantPalette", light: 81.5, dark: 33 },
};

/** Accents tuned with the muted palettes. Other variants keep MD3's accent tones. */
const mutedTones: Partial<Record<ColorRole, RoleTone>> = {
  primary: {
    palette: "primaryPalette",
    light: 34.8,
    dark: 77.8,
    against: ["surfaceContainerHighest", SECONDARY_TEXT],
  },
  onPrimary: {
    palette: "primaryPalette",
    light: 100,
    dark: 12.3,
    chroma: 0.5,
    against: ["primary", TEXT],
  },
  primaryContainer: { palette: "primaryPalette", light: 84.4, dark: 31.1, chroma: 0.62 },
  onPrimaryContainer: {
    palette: "primaryPalette",
    light: 19.5,
    dark: 92.3,
    chroma: 0.62,
    against: ["primaryContainer", TEXT],
  },
  error: {
    palette: "errorPalette",
    light: 39.8,
    dark: 72,
    against: ["surfaceContainerHighest", SECONDARY_TEXT],
  },
  onError: { palette: "errorPalette", light: 100, dark: 5, against: ["error", TEXT] },
};

const PRIMARY_CHROMA = 32;

/** One muted accent on untinted neutral surfaces, for any seed. */
export class SchemeMuted extends DynamicScheme {
  constructor(source: Hct, isDark: boolean, contrastLevel: number) {
    super({
      contrastLevel,
      // Red loses its muted look on dark surfaces at MD3's chroma.
      errorPalette: TonalPalette.fromHueAndChroma(24, isDark ? 34 : 72),
      isDark,
      neutralPalette: TonalPalette.fromHueAndChroma(source.hue, 0),
      neutralVariantPalette: TonalPalette.fromHueAndChroma(source.hue, 0),
      primaryPalette: TonalPalette.fromHueAndChroma(source.hue, PRIMARY_CHROMA),
      sourceColorHct: source,
      // Supplies the secondary and tertiary palettes.
      variant: Variant.TONAL_SPOT,
    });
  }
}

function roleTone(role: ColorRole, scheme: DynamicScheme): RoleTone | undefined {
  return (scheme instanceof SchemeMuted ? mutedTones[role] : undefined) ?? surfaceTones[role];
}

/** The tone for a role, moved away from its background when the contrast level asks for more. */
function resolveTone(rule: RoleTone, scheme: DynamicScheme): number {
  const tone = scheme.isDark ? rule.dark : rule.light;
  const background = rule.against && roleTone(rule.against[0], scheme);
  if (!rule.against || !background || scheme.contrastLevel <= 0) {
    return tone;
  }

  const backgroundTone = resolveTone(background, scheme);
  const current = Contrast.ratioOfTones(tone, backgroundTone);
  const target = current + (rule.against[1] - current) * scheme.contrastLevel;
  if (target <= current) {
    return tone;
  }
  return tone > backgroundTone
    ? Contrast.lighterUnsafe(backgroundTone, target)
    : Contrast.darkerUnsafe(backgroundTone, target);
}

/** The Fitted Panel color for a role, or `undefined` where MD3's own color applies. */
export function panelColor(role: ColorRole, scheme: DynamicScheme): number | undefined {
  const rule = roleTone(role, scheme);
  if (!rule) {
    return undefined;
  }
  const { chroma, hue } = scheme[rule.palette];
  return TonalPalette.fromHueAndChroma(hue, chroma * (rule.chroma ?? 1)).tone(
    resolveTone(rule, scheme),
  );
}
