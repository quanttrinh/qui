import { css } from "#styled-system/css";

import { focusRingInset } from "../shared/styles";

export const styles = {
  numberTriggers: css({
    display: "flex",
    flexShrink: 0,
    h: "full",
  }),
  stepper: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    w: "10",
    h: "full",
    color: "onSurfaceVariant",
    cursor: "pointer",
    fontSize: "sm",
    bgColor: "transparent",
    borderWidth: "0",
    borderInlineStartWidth: "1px",
    borderColor: "outlineVariant",
    "&:hover": { color: "onSurface", bgColor: "surfaceContainerHighest" },
    "&:focus-visible": focusRingInset,
    "&:disabled": { opacity: 0.45, cursor: "not-allowed" },
  }),
  stepperIcon: css({ w: "4", h: "4" }),
};
