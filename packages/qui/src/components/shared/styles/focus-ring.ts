import type { SystemStyleObject } from "../../../../styled-system/types";

/** The common 2px primary focus ring. */
export const focusRing: SystemStyleObject = {
  ringWidth: "2px",
  outlineStyle: "solid",
  ringColor: "primary",
  ringOffset: "2px",
};

/** The focus ring when the outline should sit inside the edge. */
export const focusRingInset: SystemStyleObject = {
  ringWidth: "2px",
  outlineStyle: "solid",
  ringColor: "primary",
  ringOffset: "-2px",
};
