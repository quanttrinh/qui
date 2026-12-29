import type { SystemStyleObject } from "../../../../styled-system/types";

/** The look of a native popover that holds rows, such as a menu. */
export const floatingRows: SystemStyleObject = {
  gap: "2px",
  minW: "44",
  p: "1",
  overflowY: "auto",
  scrollbarWidth: "thin",
  // The browser gives popovers its own text color, so set the theme's.
  color: "onSurface",
  borderWidth: "1px",
  rounded: "floating",
  shadow: "floating",
  outlineStyle: "none",
  "&:not(:popover-open)": { display: "none" },
};
