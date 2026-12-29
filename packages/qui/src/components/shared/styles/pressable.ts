import type { SystemStyleObject } from "../../../../styled-system/types";

/**
 * The button shape: a soft square that rounds on hover and becomes a pill while
 * pressed. Set `--pressable-height` to the control height; an exact half-height
 * radius animates smoothly, while a "full" radius would jump.
 */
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
