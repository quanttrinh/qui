import type { SystemStyleObject } from "../../../../styled-system/types";

/** Needs `--pressable-height`: an exact half-height radius animates smoothly, a "full" one jumps. */
export const pressable: SystemStyleObject = {
  rounded: "control",
  transitionProperty: "border-radius, background-color",
  transitionDuration: "state",
  transitionTimingFunction: "fitted",
  "&:hover:not(:disabled, [aria-disabled=true])": {
    rounded: "calc(var(--pressable-height) * 0.35)",
  },
  "&:active:not(:disabled, [aria-disabled=true])": {
    rounded: "calc(var(--pressable-height) / 2)",
    transitionDuration: "press",
  },
};
