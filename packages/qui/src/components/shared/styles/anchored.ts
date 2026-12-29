import { css, positionTry } from "#styled-system/css";

export type PopoverPlacement = "bottom-start" | "bottom-end" | "top-start" | "top-end";

/** Shrinks the panel to the space left between its anchor and the viewport edge. */
const shrink = {
  // Shorthands such as `maxH` are not expanded here.
  maxHeight: "calc(100% - var(--qui-popover-offset, 4px) - var(--qui-popover-padding, 8px))",
};
const fit = positionTry(shrink);

/** Also centers the panel and slides it into view, for panels too wide for either edge. */
const slide = positionTry({
  ...shrink,
  positionArea: "self-block-end span-all",
  insetBlockStart: "var(--qui-popover-offset, 4px)",
  insetBlockEnd: "auto",
});

/** The panel opens on the preferred side, flips when it does not fit, and shrinks as a last resort. */
export const anchored = css({
  display: "flex",
  flexDir: "column",
  boxSizing: "border-box",
  pos: "fixed",
  inset: "auto",
  m: "0",
  p: "0",
  // `self` follows the direction of the panel, not the page.
  positionArea: "self-block-end span-self-inline-end",
  // Insets shrink the anchor area, so the gap flips with the panel.
  insetBlockStart: "var(--qui-popover-offset, 4px)",
  maxW: "calc(100vw - 2 * var(--qui-popover-padding, 8px))",
  maxH: "var(--qui-popover-max-height, none)",
  // Chromium ignores fallbacks after the fifth.
  positionTryFallbacks: `flip-block, flip-inline, flip-block flip-inline, ${slide}, ${slide} flip-block`,
  "&[data-placement=bottom-end]": { positionArea: "self-block-end span-self-inline-start" },
  "&[data-placement^=top]": {
    insetBlockStart: "auto",
    insetBlockEnd: "var(--qui-popover-offset, 4px)",
  },
  "&[data-placement=top-start]": { positionArea: "self-block-start span-self-inline-end" },
  "&[data-placement=top-end]": { positionArea: "self-block-start span-self-inline-start" },
  "&[data-no-flip]": { positionTryFallbacks: `flip-inline, ${fit}` },
  "&[data-same-width]": { w: "anchor" },
  "&[hidden]": { display: "none" },
});
