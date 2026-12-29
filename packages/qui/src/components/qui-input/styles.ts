import { css } from "#styled-system/css";

import { focusRingInset } from "../shared/styles";

export const styles = {
  trigger: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    w: "10",
    h: "full",
    color: "onSurfaceVariant",
    cursor: "pointer",
    fontSize: "md",
    bgColor: "transparent",
    borderWidth: "0",
    "&:hover": { color: "onSurface" },
    "&:focus-visible": focusRingInset,
    "&:disabled": { opacity: 0.38, cursor: "not-allowed" },
  }),
  triggerIcon: css({ w: "5", h: "5" }),
};
