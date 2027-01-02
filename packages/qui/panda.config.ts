import { defineConfig, type Preset } from "@pandacss/dev";

import { componentTags, hiddenContentTags } from "./src/utilities/styles/component-tags";
import { colorRoles, cssVariableNames } from "./src/utilities/theme/color-roles";
import { themeColors } from "./src/utilities/theme/colors";

const colorTokens = Object.fromEntries(
  colorRoles.map((role) => [role, { value: `var(${cssVariableNames[role]})` }]),
);

const themeVariables: Record<`--${string}`, string> = Object.fromEntries(
  colorRoles.map((role) => [cssVariableNames[role], themeColors[role]]),
);

export const quiPreset: Preset = {
  name: "qui",
  theme: {
    extend: {
      tokens: {
        // CSS anchor positioning: the anchor element's width.
        sizes: { anchor: { value: "anchor-size(width)" } },
        easings: { fitted: { value: "cubic-bezier(0.2, 0, 0, 1)" } },
        fontSizes: { caption: { value: "0.8125rem" }, title: { value: "1.0625rem" } },
        // The shape language from DESIGN.md. `seam` is where fitted pieces meet.
        radii: {
          seam: { value: "3px" },
          control: { value: "9px" },
          panel: { value: "12px" },
          plate: { value: "20px" },
          fieldActive: { value: "15px" },
          floating: { value: "13px" },
          card: { value: "14px" },
          itemOpen: { value: "16px" },
          dialog: { value: "18px" },
          check: { value: "4px" },
          checked: { value: "7px" },
        },
        shadows: {
          raised: {
            value: "0 1px 2px rgb(0 0 0 / 0.12), 0 5px 12px -5px rgb(0 0 0 / 0.22)",
          },
          floating: { value: "0 8px 20px -8px rgb(0 0 0 / 0.35)" },
          dialog: { value: "0 14px 32px -14px rgb(0 0 0 / 0.45)" },
        },
      },
      semanticTokens: {
        colors: colorTokens,
        // Zero under reduced motion, so every transition that uses them is instant.
        durations: {
          state: { value: { base: "180ms", _motionReduce: "0ms" } },
          press: { value: { base: "80ms", _motionReduce: "0ms" } },
        },
      },
    },
  },
  globalCss: {
    ":root": {
      colorScheme: "light",
      "--qui-seed": "#2e5b3b",
      // Preflight resets the font on every shadow host to this variable.
      "--global-font-body": "'Avenir Next', Avenir, 'Segoe UI', Ubuntu, system-ui, sans-serif",
    },
    ".dark": { colorScheme: "dark" },
    // Never `:host`, which would hide a theme from the page. `.qui-theme` recomputes the colors for its own seed.
    ":root, .qui-theme": themeVariables,
    body: {
      backgroundColor: "surface",
      color: "onSurface",
      fontFamily: "var(--global-font-body)",
      lineHeight: "1.5",
    },
    // Set per element, so scroll bars follow a theme applied to part of the page.
    "*": {
      scrollbarWidth: "thin",
      scrollbarColor: `color-mix(in srgb, var(${cssVariableNames.outline}) 85%, transparent) transparent`,
    },
    // Reaches the page and every component, because both use this stylesheet.
    "::selection": { backgroundColor: "primaryContainer", color: "onPrimaryContainer" },
    // The page keeps the full width, which is easier to grab.
    html: { scrollbarWidth: "auto" },
    "html[data-qui-scroll-locked]": {
      overflow: "hidden",
    },
    "html[data-qui-scroll-locked] body": {
      overflow: "hidden",
    },
    // Hide undefined hosts until defined so client-side loaders and Panda designSystem consumers avoid FOUC.
    [`:is(${componentTags.join(", ")}):not(:defined):not(.hydrated)`]: {
      visibility: "hidden",
    },
    [`:is(${hiddenContentTags.join(", ")}):not(:defined):not(.hydrated)`]: {
      display: "none !important",
    },
    "qui-menu:not(:defined):not(.hydrated) > :not([slot=trigger])": {
      display: "none !important",
    },
  },
};

export default defineConfig({
  presets: ["@pandacss/preset-base", "@pandacss/preset-panda", quiPreset],
  preflight: true,
  include: ["./src/**/*.{ts,tsx}"],
  exclude: [],
  outdir: "styled-system",
  optimize: {
    removeUnusedTokens: true,
    removeUnusedKeyframes: true,
  },
});
