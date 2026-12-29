import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { fieldFocus, fieldInvalid, fieldSurface, focusRingInset } from "../../styles";

export const styles = {
  host: css({ display: "block" }),
  root: css({ w: "full" }),
  control: css({
    ...fieldSurface,
    display: "flex",
    alignItems: "center",
    w: "full",
    h: "10",
    "&:focus-within": fieldFocus,
    "&[data-invalid]": fieldInvalid,
    "&[data-readonly]": { bgColor: "surfaceContainerLow" },
    "&[data-disabled]": { opacity: 0.45, cursor: "not-allowed" },
  }),
  input: css({
    flex: "1",
    minW: "0",
    h: "full",
    px: "3",
    fontSize: "sm",
    color: `var(--qui-field-text-color, ${token("colors.onSurface")})`,
    bgColor: "transparent",
    outlineStyle: "none",
    ringWidth: "0",
    borderWidth: "0",
    "&::placeholder": {
      color: `var(--qui-field-placeholder-color, ${token("colors.onSurfaceVariant")})`,
    },
    "&:disabled": { cursor: "not-allowed" },
  }),
  affix: css({
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    fontSize: "sm",
    color: "onSurfaceVariant",
  }),
  affixStart: css({ ps: "3" }),
  affixEnd: css({ pe: "3" }),
  /** An icon button at the end of the field. */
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
    "&:disabled": { opacity: 0.45, cursor: "not-allowed" },
  }),
  triggerIcon: css({ w: "5", h: "5" }),
};
