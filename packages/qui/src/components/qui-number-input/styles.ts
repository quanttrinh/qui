import { css } from "#styled-system/css";

import { focusRingInset } from "../shared/styles";

export const styles = {
  numberTriggers: css({
    display: "flex",
    flexDir: "column",
    flexShrink: 0,
    alignSelf: "center",
    h: "7",
    me: "2",
    rounded: "sm",
    overflow: "hidden",
    bgColor: "surfaceContainerHighest",
    shadow: "sm",
  }),
  stepper: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flex: "1",
    minH: "0",
    px: "1",
    color: "onSurfaceVariant",
    cursor: "pointer",
    fontSize: "sm",
    bgColor: "transparent",
    borderWidth: "0",
    "&:hover": { color: "onSurface", bgColor: "surfaceContainerHighest" },
    "&:focus-visible": focusRingInset,
    "&:disabled": { opacity: 0.38, cursor: "not-allowed" },
  }),
  stepperIcon: css({ w: "2.5", h: "2.5" }),
};
