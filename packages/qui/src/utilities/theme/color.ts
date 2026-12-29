import type { DynamicScheme } from "@material/material-color-utilities";

import {
  argbFromHex,
  Hct,
  hexFromArgb,
  MaterialDynamicColors,
  SchemeContent,
  SchemeExpressive,
  SchemeFidelity,
  SchemeFruitSalad,
  SchemeMonochrome,
  SchemeNeutral,
  SchemeRainbow,
  SchemeTonalSpot,
  SchemeVibrant,
} from "@material/material-color-utilities";

import type { ColorRole } from "./color-roles";

import { colorRoles } from "./color-roles";
import { buildRecord } from "./record";

export { colorRoles, cssVariableName, cssVariableNames, type ColorRole } from "./color-roles";

/** The palette style used to derive the scheme. Maps to the MD3 dynamic scheme variants. */
export type SchemeVariant =
  | "tonalSpot"
  | "vibrant"
  | "expressive"
  | "neutral"
  | "fidelity"
  | "content"
  | "monochrome"
  | "rainbow"
  | "fruitSalad";

const schemeVariants: Record<
  SchemeVariant,
  new (hct: Hct, isDark: boolean, contrastLevel: number) => DynamicScheme
> = {
  tonalSpot: SchemeTonalSpot,
  vibrant: SchemeVibrant,
  expressive: SchemeExpressive,
  neutral: SchemeNeutral,
  fidelity: SchemeFidelity,
  content: SchemeContent,
  monochrome: SchemeMonochrome,
  rainbow: SchemeRainbow,
  fruitSalad: SchemeFruitSalad,
};

export const DEFAULT_SOURCE = "#3e802b";
export const DEFAULT_VARIANT: SchemeVariant = "tonalSpot";
export const DEFAULT_CONTRAST = 0;

export interface ThemeOptions {
  /** Seed color as a hex string. */
  source?: string;
  /** Palette style. */
  variant?: SchemeVariant;
  /** Contrast level from `-1` (minimum) to `1` (maximum). */
  contrast?: number;
  /** Whether to build the dark scheme. */
  dark?: boolean;
}

const materialColors = new MaterialDynamicColors();

/** Build the MD3 dynamic scheme for the given options. */
export function createScheme(options: ThemeOptions = {}): DynamicScheme {
  const {
    source = DEFAULT_SOURCE,
    variant = DEFAULT_VARIANT,
    contrast = DEFAULT_CONTRAST,
    dark = false,
  } = options;
  const SchemeClass = schemeVariants[variant];
  return new SchemeClass(Hct.fromInt(argbFromHex(source)), dark, contrast);
}

/** Resolve every role in a scheme to a hex color. */
export function schemeToColors(scheme: DynamicScheme): Record<ColorRole, string> {
  return buildRecord(colorRoles, (role) => hexFromArgb(materialColors[role]().getArgb(scheme)));
}
