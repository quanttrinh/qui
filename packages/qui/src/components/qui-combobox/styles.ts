import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { fieldFocus, fieldInvalid, fieldSurface, focusRingInset } from "../shared/styles";

export const comboboxStyles = {
  host: css({ display: "block" }),
  root: css({ pos: "relative", w: "full" }),
  control: css({
    ...fieldSurface,
    display: "flex",
    alignItems: "center",
    w: "full",
    h: "10",
    "&:focus-within": fieldFocus,
    "&[data-invalid]": fieldInvalid,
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
  trigger: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    w: "9",
    h: "full",
    color: "onSurfaceVariant",
    cursor: "pointer",
    fontSize: "md",
    bgColor: "transparent",
    borderWidth: "0",
    "&:hover": { color: "onSurface" },
    "&:focus-visible": focusRingInset,
    "&:disabled": { cursor: "not-allowed" },
  }),
};
