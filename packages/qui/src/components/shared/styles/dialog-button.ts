import { token } from "#styled-system/tokens";

import type { SystemStyleObject } from "../../../../styled-system/types";

import { focusRing } from "./focus-ring";
import { pressable } from "./pressable";

/** The shared button treatment for dialog trigger and close controls. */
export const dialogButtonBase: SystemStyleObject = {
  ...pressable,
  "--pressable-height": "sizes.10",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  h: "10",
  px: "4",
  borderWidth: "0",
  bgColor: "transparent",
  color: `var(--qui-dialog-action-color, ${token("colors.primary")})`,
  font: "inherit",
  fontSize: "sm",
  fontWeight: "medium",
  cursor: "pointer",
  "&:hover": {
    bgColor: `var(--qui-dialog-action-hover-color, ${token("colors.surfaceContainerHighest")})`,
  },
  "&:focus-visible": {
    ...focusRing,
    ringColor: `var(--qui-dialog-action-focus-ring-color, ${token("colors.primary")})`,
  },
};
