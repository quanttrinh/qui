import { css } from "#styled-system/css";

import { pickerCell } from "../shared/styles/picker-cell";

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
    display: "flex",
    flexDir: "column",
    gap: "2px",
    w: "16",
    // The half row shows that there is more to scroll to.
    maxH: "calc(var(--pressable-height) * 3.5 + 10px)",
    // Leaves room for the focus ring of a selected cell.
    p: "1",
    overflowY: "auto",
    overscrollBehavior: "contain",
    scrollbarWidth: "thin",
    "&[data-day-period]": { w: "auto", minW: "16", _rtl: { order: -1 } },
  }),
  cell: `${pickerCell} ${css({ flexShrink: 0, px: "2", fontVariantNumeric: "tabular-nums" })}`,
};
