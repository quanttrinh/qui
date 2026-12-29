import { token } from "#styled-system/tokens";

import type { SystemStyleObject } from "../../../../styled-system/types";

/** The bordered surface shared by text fields and field-like triggers. */
export const fieldSurface: SystemStyleObject = {
  bgColor: `var(--qui-field-container-color, ${token("colors.surfaceContainer")})`,
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: `var(--qui-field-outline-color, ${token("colors.outline")})`,
  rounded: "control",
  overflow: "hidden",
  transitionProperty: "border-color, border-radius",
  transitionDuration: "state",
  transitionTimingFunction: "fitted",
  "&:hover:not([data-invalid], :focus-within)": {
    borderColor: `var(--qui-field-outline-hover-color, ${token("colors.onSurfaceVariant")})`,
  },
};

/** A focused or open field: a 2px edge drawn over the border, and softer corners. */
export const fieldFocus: SystemStyleObject = {
  rounded: "fieldActive",
  "&:not([data-invalid])": {
    borderColor: `var(--qui-field-focus-border-color, ${token("colors.primary")})`,
    ringWidth: "2px",
    outlineStyle: "solid",
    ringColor: `var(--qui-field-focus-ring-color, ${token("colors.primary")})`,
    ringOffset: "-1px",
  },
  // Keeps the error color and gets thicker, so focus stays visible.
  "&[data-invalid]": { ringOffset: "0" },
};

/** An invalid field: the same 2px edge in the error color. */
export const fieldInvalid: SystemStyleObject = {
  borderColor: `var(--qui-field-error-color, ${token("colors.error")})`,
  ringWidth: "2px",
  outlineStyle: "solid",
  ringColor: `var(--qui-field-error-color, ${token("colors.error")})`,
  ringOffset: "-1px",
};
