import { css, cx } from "#styled-system/css";

import { focusRing, focusRingInset, pressable } from "../shared/styles";

const button = css({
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

/** A day or month. Like a selected option, it fills and becomes fully round. */
const cell = css({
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
});

export const styles = {
  calendar: css({
    "--calendar-cell": "36px",
    "--pressable-height": "var(--calendar-cell)",
    w: "calc(var(--calendar-cell) * 7 + 12px)",
    cursor: "default",
    "@media (pointer: coarse)": {
      // Shrinks to fit the narrowest phones.
      "--calendar-cell": "min(40px, (100vw - 56px) / 7)",
    },
  }),
  header: css({ display: "flex", alignItems: "center", gap: "2px" }),
  title: cx(
    button,
    css({ gap: "1", px: "2", me: "auto", fontWeight: "medium", color: "onSurface" }),
  ),
  titleIcon: css({
    w: "5",
    h: "5",
    color: "onSurfaceVariant",
    transitionProperty: "transform",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
    "[aria-expanded=true] > &": { transform: "rotate(180deg)" },
  }),
  pageButton: cx(button, css({ w: "var(--calendar-cell)", color: "onSurfaceVariant" })),
  icon: css({ w: "5", h: "5", _rtl: { transform: "scaleX(-1)" } }),
  // Six weeks and the headings, so the panel keeps its size on every page.
  grid: css({
    display: "flex",
    flexDir: "column",
    gap: "2px",
    h: "calc(var(--calendar-cell) * 6 + 24px + 12px)",
    marginBlockStart: "1",
    outlineStyle: "none",
  }),
  week: css({ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px" }),
  months: css({ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "2px" }),
  weekday: css({
    h: "6",
    lineHeight: "24px",
    fontSize: "xs",
    fontWeight: "medium",
    textAlign: "center",
    color: "onSurfaceVariant",
  }),
  day: cx(button, cell),
  month: cx(button, cell, css({ "--pressable-height": "calc(var(--calendar-cell) * 1.5)" })),
  footer: css({ display: "flex", justifyContent: "flex-end", marginBlockStart: "1" }),
  textButton: cx(button, css({ px: "3", color: "primary", fontWeight: "medium" })),
};
