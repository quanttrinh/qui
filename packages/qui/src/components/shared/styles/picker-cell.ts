import { css, cx } from "#styled-system/css";

import { focusRing, focusRingInset } from "./focus-ring";
import { pressable } from "./pressable";

/** A button inside a picker's popup. */
export const pickerButton = css({
  ...pressable,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  h: "var(--pressable-height)",
  p: "0",
  fontSize: "sm",
  bgColor: "transparent",
  borderWidth: "0",
  cursor: "pointer",
  "&:hover:not(:disabled, [aria-disabled=true], [data-selected])": {
    bgColor: "surfaceContainerHighest",
  },
  "&:focus-visible": focusRingInset,
  "&:disabled, &[aria-disabled=true]": { opacity: 0.45, cursor: "not-allowed" },
});

/** A value to pick. Like a selected option, it fills and becomes fully round. */
export const pickerCell = cx(
  pickerButton,
  css({
    w: "full",
    color: "onSurface",
    "&[aria-current]": { boxShadow: "inset 0 0 0 1px {colors.outline}" },
    "&[data-selected]": {
      color: "onPrimary",
      bgColor: "primary",
      fontWeight: "medium",
      rounded: "calc(var(--pressable-height) / 2)",
      boxShadow: "none",
      "&:hover": { bgColor: "color-mix(in srgb, {colors.primary}, currentColor 16%)" },
      "&:focus-visible": focusRing,
    },
  }),
);
