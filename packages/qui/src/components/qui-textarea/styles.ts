import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { fieldFocus, fieldInvalid, fieldSurface } from "../shared/styles";

export const styles = {
  host: css({ display: "block" }),
  root: css({ w: "full" }),
  control: css({
    ...fieldSurface,
    display: "flex",
    flexDir: "column",
    w: "full",
    "&:focus-within": fieldFocus,
    "&[data-invalid]": fieldInvalid,
    "&[data-readonly]": { bgColor: "surfaceContainerLow" },
    "&[data-disabled]": { opacity: 0.45, cursor: "not-allowed" },
  }),
  textarea: css({
    display: "block",
    w: "full",
    minH: "0",
    p: "3",
    textStyle: "sm",
    lineHeight: "snug",
    color: `var(--qui-field-text-color, ${token("colors.onSurface")})`,
    bgColor: "transparent",
    outlineStyle: "none",
    ringWidth: "0",
    borderWidth: "0",
    resize: "vertical",
    "&::placeholder": {
      color: `var(--qui-field-placeholder-color, ${token("colors.onSurfaceVariant")})`,
    },
    "&:disabled": { cursor: "not-allowed" },
    "&[data-resize=auto], &[data-resize=none]": { resize: "none" },
    // `field-sizing: content` ignores the `rows` attribute, so the limits are
    // rows plus this element's block padding. Without `maxRows` the maximum is
    // invalid and falls back to `none`; a smaller maximum loses to the minimum.
    "&[data-resize=auto]": {
      fieldSizing: "content",
      boxSizing: "border-box",
      // Overrides the inline height left by dragging the native resize handle.
      h: "auto!",
      minH: "calc(var(--textarea-rows) * 1lh + {spacing.6})",
      maxH: "calc(var(--textarea-max-rows) * 1lh + {spacing.6})",
    },
  }),
  counter: css({
    px: "3",
    paddingBlockEnd: "2",
    textAlign: "end",
    fontSize: "caption",
    color: "onSurfaceVariant",
  }),
};
