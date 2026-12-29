import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { fieldSurface, focusRingFlush } from "../../styles";

export const styles = {
  host: css({ display: "block" }),
  root: css({ w: "full" }),
  control: css({
    ...fieldSurface,
    display: "flex",
    alignItems: "center",
    w: "full",
    h: "10",
    "&:focus-within": {
      ...focusRingFlush,
      ringColor: `var(--qui-field-focus-ring-color, ${token("colors.primary")})`,
      borderColor: `var(--qui-field-focus-border-color, ${token("colors.primary")})`,
    },
    "&[data-invalid]": { borderColor: `var(--qui-field-error-color, ${token("colors.error")})` },
    "&[data-readonly]": { bgColor: "surfaceContainerLow" },
    "&[data-disabled]": { opacity: 0.38, cursor: "not-allowed" },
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
};
