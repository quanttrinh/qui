import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { fieldFocus, fieldInvalid, fieldSurface } from "../shared/styles";

const LENGTH = "var(--qui-otp-input-length)";
const FULL_CELL = "var(--qui-otp-input-cell-width, 2.75rem)";
/** Whole pixels, because WebKit rounds the dividers. 0.9px keeps an exact fit from rounding down. */
const CELL = `round(down, min(${FULL_CELL}, (100cqi - 0.9px) / ${LENGTH}), 1px)`;
/** The space beside a character. Every monospace character is 1ch wide. */
const GAP = `${CELL} - 1ch`;
const SELECTED = token("colors.primaryContainer");
/** Two rings of copies of the character, which together look like a background behind it. */
const SELECTED_SHADOW = `4px 0 ${SELECTED}, 3.7px 1.5px ${SELECTED}, 2.8px 2.8px ${SELECTED}, 1.5px 3.7px ${SELECTED}, 0 4px ${SELECTED}, -1.5px 3.7px ${SELECTED}, -2.8px 2.8px ${SELECTED}, -3.7px 1.5px ${SELECTED}, -4px 0 ${SELECTED}, -3.7px -1.5px ${SELECTED}, -2.8px -2.8px ${SELECTED}, -1.5px -3.7px ${SELECTED}, 0 -4px ${SELECTED}, 1.5px -3.7px ${SELECTED}, 2.8px -2.8px ${SELECTED}, 3.7px -1.5px ${SELECTED}, 2px 0 ${SELECTED}, 1.4px 1.4px ${SELECTED}, 0 2px ${SELECTED}, -1.4px 1.4px ${SELECTED}, -2px 0 ${SELECTED}, -1.4px -1.4px ${SELECTED}, 0 -2px ${SELECTED}, 1.4px -1.4px ${SELECTED}`;

export const styles = {
  host: css({ display: "block" }),
  root: css({
    "--qui-otp-input-length": "6",
    // Sizes server-rendered HTML before JavaScript loads. Safari before 27.3 waits for the inline style.
    "@supports (x: attr(x type(*)))": {
      "--qui-otp-input-length": "attr(data-length type(<number>), 6)",
    },
    w: "full",
    containerType: "inline-size",
    // Without this, a container has no width in a flex row.
    containIntrinsicInlineSize: `calc(${FULL_CELL} * ${LENGTH} + 1px)`,
  }),
  control: css({
    ...fieldSurface,
    // `hidden` would let the browser scroll the row to the caret.
    overflow: "clip",
    // Two borders, less the last divider.
    w: `calc(${CELL} * ${LENGTH} + 1px)`,
    h: "12",
    "&:focus-within": fieldFocus,
    "&[data-invalid]": fieldInvalid,
    "&[data-readonly]": { bgColor: "surfaceContainerLow" },
    "&[data-disabled]": { opacity: 0.45, cursor: "not-allowed" },
  }),
  /** One cell wider than the row, so a full code does not scroll. */
  input: css({
    display: "block",
    w: `calc(${CELL} * (${LENGTH} + 1))`,
    maxW: "none",
    h: "full",
    p: "0",
    // Unlike padding, this does not cut off the highlight of the first character.
    textIndent: `calc((${GAP}) / 2)`,
    fontFamily: "mono",
    fontSize: "xl",
    letterSpacing: `calc(${GAP})`,
    color: `var(--qui-field-text-color, ${token("colors.onSurface")})`,
    bgColor: "transparent",
    bgImage: `linear-gradient(to left, ${token("colors.outlineVariant")} 1px, transparent 1px)`,
    bgSize: `calc(${CELL}) 100%`,
    outlineStyle: "none",
    ringWidth: "0",
    borderWidth: "0",
    "&::placeholder": {
      color: `var(--qui-field-placeholder-color, ${token("colors.onSurfaceVariant")})`,
    },
    // A selection background would also cover the letter spacing. High contrast mode removes shadows.
    "@media (forced-colors: none)": {
      "&::selection": {
        color: "onPrimaryContainer",
        bgColor: "transparent",
        textShadow: SELECTED_SHADOW,
      },
    },
    "&:disabled": { cursor: "not-allowed" },
  }),
};
