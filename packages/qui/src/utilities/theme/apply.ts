import type { ColorRole, ThemeOptions } from "./color.js";

import { colorRoles, createScheme, cssVariableNames, schemeToColors } from "./color.js";

function defaultTarget(): HTMLElement | undefined {
  return typeof document === "undefined" ? undefined : document.documentElement;
}

/** Write every resolved role onto an element as `--md-sys-color-*`. */
export function setColors(colors: Readonly<Record<ColorRole, string>>, target?: HTMLElement): void {
  const element = target ?? defaultTarget();
  if (!element) {
    return;
  }

  // CSP allows setting CSSOM properties, but not `cssText` or a style attribute.
  for (const role of colorRoles) {
    element.style.setProperty(cssVariableNames[role], colors[role]);
  }
}

/** Applies the scheme's colors to an element, if there is a DOM, and returns them. */
export function applyTheme(
  options: ThemeOptions = {},
  target?: HTMLElement,
): Readonly<Record<ColorRole, string>> {
  const colors = schemeToColors(createScheme(options));
  setColors(colors, target);
  return colors;
}

/** Falls back to the stylesheet's colors. */
export function clearColors(target?: HTMLElement): void {
  const element = target ?? defaultTarget();
  if (!element) {
    return;
  }

  for (const role of colorRoles) {
    element.style.removeProperty(cssVariableNames[role]);
  }
}
