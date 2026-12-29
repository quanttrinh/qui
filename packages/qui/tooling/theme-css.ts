import type { ColorRole } from "../src/utilities/theme/index.js";

import {
  colorRoles,
  createScheme,
  cssVariableNames,
  schemeToColors,
} from "../src/utilities/theme/index.js";

function declarations(colors: Record<ColorRole, string>): string {
  return colorRoles.map((role) => `${cssVariableNames[role]}:${colors[role]};`).join("");
}

/** The default theme. Panda would also set it on `:host`, which hides a theme from the page. */
export function themeCss(): string {
  const light = schemeToColors(createScheme({ dark: false }));
  const dark = schemeToColors(createScheme({ dark: true }));
  const properties = colorRoles.map(
    (role) =>
      `@property ${cssVariableNames[role]}{syntax:'<color>';inherits:true;initial-value:${light[role]};}`,
  );
  return `${properties.join("")}@layer base{:root{${declarations(light)}}.dark{${declarations(dark)}}}`;
}
