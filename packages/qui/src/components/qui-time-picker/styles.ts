import { css } from "#styled-system/css";

import { pickerButton, pickerCell } from "../shared/styles/picker-cell";

export const styles = {
  // Digits run left to right in every language, so the columns do too.
  times: css({
    "--pressable-height": "36px",
    display: "flex",
    gap: "1",
    direction: "ltr",
    cursor: "default",
    "@media (pointer: coarse)": { "--pressable-height": "40px" },
  }),
  column: css({
    position: "relative",
    w: "16",
    // Lets the scroll buttons follow the list beside them.
    timelineScope: "--times",
    "&[data-day-period]": { w: "auto", minW: "16", _rtl: { order: -1 } },
  }),
  list: css({
    scrollTimelineName: "--times",
    position: "relative",
    display: "flex",
    flexDir: "column",
    gap: "2px",
    // Without the scroll buttons, half a row shows that there is more to scroll to.
    maxH: "calc(var(--pressable-height) * 3.5 + 10px)",
    "@supports (animation-timeline: scroll())": {
      maxH: "calc(var(--pressable-height) * 3 + 12px)",
    },
    // Leaves room for the focus ring of a selected cell.
    p: "1",
    overflowY: "auto",
    overscrollBehavior: "contain",
    scrollbarWidth: "thin",
  }),
  cell: `${pickerCell} ${css({ flexShrink: 0, px: "2", fontVariantNumeric: "tabular-nums" })}`,
  /** Sits in the padding of the panel. The scroll position shows it while there is more on its side. */
  scrollButton: `${pickerButton} ${css({
    "--pressable-height": "16px",
    position: "absolute",
    insetInline: "3",
    "& > svg": { w: "18px", h: "18px" },
    color: "onSurfaceVariant",
    visibility: "hidden",
    "@supports (animation-timeline: scroll())": {
      animationName: "appear",
      animationTimingFunction: "linear",
      animationFillMode: "both",
      animationTimeline: "--times",
    },
  })}`,
  start: css({
    insetBlockStart: "-12px",
    animationRange: "0 1px",
    "& > svg": { transform: "rotate(180deg)" },
  }),
  end: css({
    insetBlockEnd: "-12px",
    animationDirection: "reverse",
    animationRange: "calc(100% - 1px) 100%",
  }),
};
