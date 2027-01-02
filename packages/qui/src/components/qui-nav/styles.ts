import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import type { SystemStyleObject } from "../../../styled-system/types";

import { focusRingInset } from "../shared/styles";

/** A link or group header at rest. */
export const navRow: SystemStyleObject = {
  display: "flex",
  alignItems: "center",
  gap: "2",
  boxSizing: "border-box",
  minH: "9",
  px: "3",
  rounded: "control",
  fontSize: "sm",
  cursor: "pointer",
  transitionProperty: "border-radius, background-color",
  transitionDuration: "state",
  transitionTimingFunction: "fitted",
  "@media (pointer: coarse)": { minH: "11" },
};

export const CURRENT = "[aria-current]:not([aria-current=false])";

/** The closed group that holds the current link. */
export const currentRow: SystemStyleObject = {
  rounded: "plate",
  bgColor: `var(--qui-nav-current-container-color, ${token("colors.primaryContainer")})`,
  color: `var(--qui-nav-current-color, ${token("colors.onPrimaryContainer")})`,
  fontWeight: "medium",
};

/** Page styles, such as a CSS reset, win over `::slotted()` unless a rule is `!important`. */
export const navLinks = css({
  "& ::slotted(a)": {
    ...navRow,
    flexShrink: 0,
    px: "3!",
    py: "1.5!",
    rounded: "control!",
    fontSize: "sm!",
    color: `var(--qui-nav-link-color, ${token("colors.onSurfaceVariant")}) !important`,
    textDecoration: "none !important",
  },
  "& ::slotted(a:hover)": {
    bgColor: `var(--qui-nav-hover-color, ${token("colors.surfaceContainerHighest")})`,
  },
  "& ::slotted(a:focus-visible)": focusRingInset,
  [`& ::slotted(a${CURRENT})`]: {
    rounded: "plate!",
    bgColor: `var(--qui-nav-current-container-color, ${token("colors.primaryContainer")})`,
    color: `var(--qui-nav-current-color, ${token("colors.onPrimaryContainer")}) !important`,
    fontWeight: "medium!",
  },
  // Forced colors remove the fill.
  "@media (forced-colors: active)": {
    [`& ::slotted(a${CURRENT})`]: { textDecoration: "underline !important" },
  },
});
