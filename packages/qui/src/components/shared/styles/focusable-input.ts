import type { SystemStyleObject } from "../../../../styled-system/types";

/** Keeps a layout box, so the browser can focus it for validation. Pointer events stay on the label. */
export const focusableInputOverlay: SystemStyleObject = {
  pos: "absolute",
  inset: "0",
  w: "full",
  h: "full",
  m: "0",
  p: "0",
  borderWidth: "0",
  opacity: "0",
  pointerEvents: "none",
};
