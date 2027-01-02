import { css, positionTry } from "#styled-system/css";

export type PopoverPlacement =
  | "bottom-start"
  | "bottom-end"
  | "top-start"
  | "top-end"
  | "end-start"
  | "end-end"
  | "start-start"
  | "start-end";
export type PopoverSpace = "none" | "sm" | "md" | "lg";
export type PopoverMaxHeight = "sm" | "md" | "lg";

/** Shrinks the panel to the space left between its anchor and the viewport edge. */
const shrink = {
  // Shorthands such as `maxH` are not expanded here.
  maxHeight: "calc(100% - var(--popover-offset) - var(--popover-padding))",
};
const fit = positionTry(shrink);

/** Also centers the panel and slides it into view, for panels too wide for either edge. */
const slide = positionTry({
  ...shrink,
  positionArea: "self-block-end span-all",
  insetBlockStart: "var(--popover-offset)",
  insetBlockEnd: "auto",
});

/** Inline equivalent for panels beside an anchor when neither vertical edge fits. */
const slideInline = positionTry({
  ...shrink,
  positionArea: "self-inline-end span-all",
  insetInlineStart: "var(--popover-offset)",
  insetInlineEnd: "auto",
  insetBlockStart: "auto",
  insetBlockEnd: "auto",
});

/** The panel opens on the preferred side, flips when it does not fit, and shrinks as a last resort. */
export const anchored = css({
  // Every panel sets these, so a popup inside another one does not inherit its sizes.
  "--popover-offset": "var(--qui-popover-offset, 4px)",
  "--popover-padding": "var(--qui-popover-padding, 8px)",
  "--popover-max-height": "var(--qui-popover-max-height, 100vh)",
  "&[data-offset=none]": { "--popover-offset": "0px" },
  "&[data-offset=sm]": { "--popover-offset": "4px" },
  "&[data-offset=md]": { "--popover-offset": "8px" },
  "&[data-offset=lg]": { "--popover-offset": "16px" },
  "&[data-padding=none]": { "--popover-padding": "0px" },
  "&[data-padding=sm]": { "--popover-padding": "4px" },
  "&[data-padding=md]": { "--popover-padding": "8px" },
  "&[data-padding=lg]": { "--popover-padding": "16px" },
  "&[data-max-height=sm]": { "--popover-max-height": "160px" },
  "&[data-max-height=md]": { "--popover-max-height": "320px" },
  "&[data-max-height=lg]": { "--popover-max-height": "480px" },
  display: "flex",
  flexDir: "column",
  boxSizing: "border-box",
  pos: "fixed",
  inset: "auto",
  m: "0",
  p: "0",
  // `self` follows the direction of the panel, not the page.
  positionArea: "self-block-end span-self-inline-end",
  maxW: "calc(100vw - 2 * var(--popover-padding))",
  maxH: "var(--popover-max-height)",
  // Chromium ignores fallbacks after the fifth.
  positionTryFallbacks: `flip-block, flip-inline, flip-block flip-inline, ${slide}, ${slide} flip-block`,
  // Insets shrink the anchor area, so the gap flips with the panel.
  "&:not([data-placement]), &[data-placement^=bottom]": {
    insetBlockStart: "var(--popover-offset)",
  },
  "&[data-placement=bottom-end]": { positionArea: "self-block-end span-self-inline-start" },
  "&[data-placement^=top]": {
    insetBlockEnd: "var(--popover-offset)",
  },
  "&[data-placement=top-start]": { positionArea: "self-block-start span-self-inline-end" },
  "&[data-placement=top-end]": { positionArea: "self-block-start span-self-inline-start" },
  "&[data-placement^=end], &[data-placement^=start]": {
    positionTryFallbacks: `flip-inline, flip-block, flip-inline flip-block, ${slideInline}, ${slideInline} flip-inline`,
  },
  "&[data-placement^=end]": { insetInlineStart: "var(--popover-offset)" },
  "&[data-placement^=start]": { insetInlineEnd: "var(--popover-offset)" },
  "&[data-placement=end-start]": { positionArea: "self-inline-end span-self-block-end" },
  "&[data-placement=end-end]": { positionArea: "self-inline-end span-self-block-start" },
  "&[data-placement=start-start]": { positionArea: "self-inline-start span-self-block-end" },
  "&[data-placement=start-end]": { positionArea: "self-inline-start span-self-block-start" },
  "&[data-no-flip]": { positionTryFallbacks: `flip-inline, ${fit}` },
  "&[data-no-flip][data-placement^=end], &[data-no-flip][data-placement^=start]": {
    positionTryFallbacks: `flip-block, ${fit}`,
  },
  "&[data-same-width]": { w: "anchor" },
  "&[hidden]": { display: "none" },
});
