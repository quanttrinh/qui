import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

export const styles = {
  host: css({ display: "inline-block" }),
  root: css({
    display: "inline-flex",
    alignItems: "stretch",
    gap: "2px",
    p: "3px",
    maxW: "full",
    rounded: "panel",
    overflow: "hidden",
    bgColor: `var(--qui-toggle-group-container-color, ${token("colors.surfaceContainerHighest")})`,
    "&[data-orientation=vertical]": { flexDir: "column" },
    "&[data-invalid]": {
      ringWidth: "2px",
      outlineStyle: "solid",
      ringColor: `var(--qui-toggle-group-error-color, ${token("colors.error")})`,
      ringOffset: "-1px",
    },
    "&[data-disabled]": {
      cursor: "not-allowed",
      bgColor: "color-mix(in srgb, {colors.onSurface} 9%, transparent)",
    },
  }),
};
