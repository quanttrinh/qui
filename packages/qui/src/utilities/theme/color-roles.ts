import { buildRecord } from "./record";

/** Free of the Material color utilities, so the Panda preset can import it without them. */
export const colorRoles = [
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "inversePrimary",
  "secondary",
  "onSecondary",
  "secondaryContainer",
  "onSecondaryContainer",
  "tertiary",
  "onTertiary",
  "tertiaryContainer",
  "onTertiaryContainer",
  "error",
  "onError",
  "errorContainer",
  "onErrorContainer",
  "background",
  "onBackground",
  "surface",
  "onSurface",
  "surfaceVariant",
  "onSurfaceVariant",
  "surfaceTint",
  "inverseSurface",
  "inverseOnSurface",
  "outline",
  "outlineVariant",
  "scrim",
  "shadow",
  "surfaceDim",
  "surfaceBright",
  "surfaceContainerLowest",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
  "primaryFixed",
  "primaryFixedDim",
  "onPrimaryFixed",
  "onPrimaryFixedVariant",
  "secondaryFixed",
  "secondaryFixedDim",
  "onSecondaryFixed",
  "onSecondaryFixedVariant",
  "tertiaryFixed",
  "tertiaryFixedDim",
  "onTertiaryFixed",
  "onTertiaryFixedVariant",
] as const;

export type ColorRole = (typeof colorRoles)[number];

const UPPERCASE = /[A-Z]/gu;

/** `onPrimaryContainer` -> `on-primary-container`. */
function toKebabCase(value: string): string {
  return value.replaceAll(UPPERCASE, (character) => `-${character.toLowerCase()}`);
}

export function cssVariableName(role: ColorRole): `--${string}` {
  return `--md-sys-color-${toKebabCase(role)}`;
}

export const cssVariableNames = buildRecord(colorRoles, cssVariableName);
