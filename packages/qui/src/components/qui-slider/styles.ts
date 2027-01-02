import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { focusRing } from "../shared/styles";

const THUMB = "var(--qui-slider-thumb-size, 20px)";
const TRACK = "var(--qui-slider-track-size, 4px)";

const trackColor = `var(--qui-slider-track-color, ${token("colors.surfaceContainerHighest")})`;
const fillColor = `var(--qui-slider-fill-color, ${token("colors.primary")})`;
const thumbColor = `var(--qui-slider-thumb-color, ${token("colors.primary")})`;
const errorColor = `var(--qui-slider-error-color, ${token("colors.error")})`;

const focusThumb = {
  ...focusRing,
  ringColor: `var(--qui-slider-focus-ring-color, ${token("colors.primary")})`,
};

export const styles = {
  host: css({ display: "block" }),
  root: css({
    "--slider-from": "0%",
    "--slider-size": "0%",
    // Draws the fill before JavaScript loads, so server-rendered HTML matches hydration.
    "@supports (x: attr(x type(*)))": {
      "--slider-from": `calc(attr(data-from type(<number>), 0) * 1%)`,
      "--slider-size": `calc(attr(data-size type(<number>), 0) * 1%)`,
    },
    pos: "relative",
    display: "block",
    w: "full",
    h: "10",
    touchAction: "none",
    userSelect: "none",
    cursor: "pointer",
    "&[data-orientation=vertical]": { w: "10", h: "40" },
    "&[data-disabled]": { cursor: "not-allowed", opacity: 0.45 },
    "&[data-readonly]": { cursor: "default" },
  }),
  track: css({
    pos: "relative",
    display: "block",
    w: "full",
    h: "full",
    "&::before": {
      content: '""',
      pos: "absolute",
      bgColor: trackColor,
      rounded: "full",
    },
    "[data-orientation=horizontal] &": {
      w: `calc(100% - ${THUMB})`,
      marginInline: `calc(${THUMB} / 2)`,
      "&::before": { insetBlock: "0", marginBlock: "auto", insetInline: "0", h: TRACK },
    },
    "[data-orientation=vertical] &": {
      h: `calc(100% - ${THUMB})`,
      marginBlock: `calc(${THUMB} / 2)`,
      "&::before": { insetBlock: "0", insetInline: "0", marginInline: "auto", w: TRACK, h: "full" },
    },
  }),
  fill: css({
    pos: "absolute",
    bgColor: fillColor,
    rounded: "full",
    "[data-invalid] &": { bgColor: errorColor },
    "[data-orientation=horizontal] &": {
      insetInlineStart: "var(--slider-from)",
      inlineSize: "var(--slider-size)",
      insetBlock: "0",
      marginBlock: "auto",
      h: TRACK,
    },
    "[data-orientation=vertical] &": {
      insetBlockEnd: "var(--slider-from)",
      blockSize: "var(--slider-size)",
      insetInline: "0",
      marginInline: "auto",
      w: TRACK,
    },
  }),
  thumb: css({
    "--slider-thumb-position": "0%",
    // Draws the thumbs before JavaScript loads, so server-rendered HTML matches hydration.
    "@supports (x: attr(x type(*)))": {
      "--slider-thumb-position": "calc(attr(data-position type(<number>), 0) * 1%)",
    },
    pos: "absolute",
    w: THUMB,
    h: THUMB,
    bgColor: thumbColor,
    borderRadius: `calc(${THUMB} * 0.3)`,
    transitionProperty: "border-radius",
    transitionDuration: "state",
    transitionTimingFunction: "fitted",
    "[data-invalid] &": { bgColor: errorColor },
    "[data-orientation=horizontal] &": {
      insetBlock: "0",
      marginBlock: "auto",
      insetInlineStart: "var(--slider-thumb-position)",
      marginInlineStart: `calc(${THUMB} / -2)`,
    },
    "[data-orientation=vertical] &": {
      insetInline: "0",
      marginInline: "auto",
      insetBlockEnd: "var(--slider-thumb-position)",
      marginBlockEnd: `calc(${THUMB} / -2)`,
    },
    "[data-orientation]:not([data-disabled]):hover &": { borderRadius: `calc(${THUMB} * 0.35)` },
    "[data-orientation]:not([data-disabled]):active &": { borderRadius: `calc(${THUMB} / 2)` },
    "[data-orientation]:has(input:focus-visible) &": focusThumb,
  }),
  input: css({
    pos: "absolute",
    inset: "0",
    w: "full",
    h: "full",
    m: "0",
    p: "0",
    opacity: "0",
    pointerEvents: "none",
    appearance: "none",
  }),
};
