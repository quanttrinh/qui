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
import { panelColor, SchemeMuted } from "./panel-colors";
import { buildRecord } from "./record";

export { colorRoles, cssVariableName, cssVariableNames, type ColorRole } from "./color-roles";

/** The palette style used to derive the scheme: `muted` is the qui design, the rest are MD3 variants. */
export type SchemeVariant =
  | "muted"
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
  muted: SchemeMuted,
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

export const DEFAULT_SOURCE = "#2e5b3b";
export const DEFAULT_VARIANT: SchemeVariant = "muted";
export const DEFAULT_CONTRAST = 0;

export interface ThemeOptions {
  source?: string;
  variant?: SchemeVariant;
  /** Contrast level from `-1` (minimum) to `1` (maximum). */
  contrast?: number;
  dark?: boolean;
}

const materialColors = new MaterialDynamicColors();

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

export function schemeToColors(scheme: DynamicScheme): Record<ColorRole, string> {
  return buildRecord(colorRoles, (role) =>
    hexFromArgb(panelColor(role, scheme) ?? materialColors[role]().getArgb(scheme)),
  );
}
