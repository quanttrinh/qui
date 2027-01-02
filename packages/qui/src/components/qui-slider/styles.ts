import { css } from "#styled-system/css";
import { token } from "#styled-system/tokens";

import { focusRing } from "../shared/styles";

const THUMB = "var(--qui-slider-thumb-size, 20px)";
const TRACK = "var(--qui-slider-track-size, 4px)";

const trackColor = `var(--qui-slider-track-color, ${token("colors.surfaceContainerHighest")})`;
const fillColor = `var(--qui-slider-fill-color, ${token("colors.primary")})`;
const thumbColor = `var(--qui-slider-thumb-color, ${token("colors.primary")})`;
const errorColor = `var(--qui-slider-error-color, ${token("colors.error")})`;

const thumb = {
  appearance: "none",
  w: THUMB,
  h: THUMB,
  borderWidth: "0",
  bgColor: "var(--slider-thumb-active-color)",
  borderRadius: `calc(${THUMB} * 0.3)`,
  pointerEvents: "auto",
  transitionProperty: "border-radius",
  transitionDuration: "state",
  transitionTimingFunction: "fitted",
};

export const styles = {
  host: css({ display: "block" }),
  root: css({
    "--slider-from": "0%",
    "--slider-size": "0%",
    "--slider-thumb-active-color": thumbColor,
    "&[data-invalid]": { "--slider-thumb-active-color": errorColor },
    // Draws the fill before JavaScript loads, so server-rendered HTML matches hydration.
    "@supports (x: attr(x type(*)))": {
      "--slider-from": `calc(attr(data-from type(<number>), 0) * 1%)`,
      "--slider-size": `calc(attr(data-size type(<number>), 0) * 1%)`,
    },
    pos: "relative",
    display: "block",
    w: "full",
    h: "10",
    userSelect: "none",
    "&[data-orientation=vertical]": { w: "10", h: "40" },
    "&[data-disabled]": { cursor: "not-allowed", opacity: 0.45 },
    "&[data-readonly]": { cursor: "default" },
  }),
  track: css({
    pos: "relative",
    display: "block",
    w: "full",
    h: "full",
    pointerEvents: "none",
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
  input: css({
    pos: "absolute",
    inset: "0",
    w: "full",
    h: "full",
    m: "0",
    p: "0",
    appearance: "none",
    bgColor: "transparent",
    cursor: "pointer",
    outlineStyle: "none",
    "&:focus-visible": {
      ...focusRing,
      rounded: "control",
      ringColor: `var(--qui-slider-focus-ring-color, ${token("colors.primary")})`,
    },
    "&::-webkit-slider-runnable-track": { bgColor: "transparent", borderWidth: "0" },
    "&::-moz-range-track": { bgColor: "transparent", borderWidth: "0" },
    "&::-webkit-slider-thumb": { ...thumb, marginBlockStart: `calc(${TRACK} / 2 - ${THUMB} / 2)` },
    "&::-moz-range-thumb": thumb,
    "&:hover:not(:disabled)::-webkit-slider-thumb": {
      borderRadius: `calc(${THUMB} * 0.35)`,
    },
    "&:hover:not(:disabled)::-moz-range-thumb": { borderRadius: `calc(${THUMB} * 0.35)` },
    "&:active:not(:disabled)::-webkit-slider-thumb": { borderRadius: `calc(${THUMB} / 2)` },
    "&:active:not(:disabled)::-moz-range-thumb": { borderRadius: `calc(${THUMB} / 2)` },
    "&:disabled": { cursor: "not-allowed" },
    "[data-orientation=vertical] &": { writingMode: "vertical-lr", direction: "rtl" },
    "[data-range] &": { pointerEvents: "none" },
    "[data-readonly] &": { pointerEvents: "none", cursor: "default" },
  }),
};
