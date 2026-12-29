import { afterEach, describe, expect, it } from "vitest";

import type { ColorRole } from "./color-roles";

import { colorRoles, cssVariableNames } from "./color-roles";

const SEEDS = ["#2e5b3b", "#2b4fc4", "#b4481e", "#ffd400", "#ff00aa", "#808080", "#000", "#fff"];

const PAIRS: [foreground: ColorRole, background: ColorRole, ratio: number][] = [
  ["onSurface", "surface", 7],
  ["onSurface", "surfaceContainerHighest", 7],
  ["onSurfaceVariant", "surface", 4.5],
  ["onSurfaceVariant", "surfaceContainer", 4.5],
  ["onPrimary", "primary", 4.5],
  ["onPrimaryContainer", "primaryContainer", 4.5],
  ["onSecondaryContainer", "secondaryContainer", 4.5],
  ["onTertiaryContainer", "tertiaryContainer", 4.5],
  ["onError", "error", 4.5],
  ["primary", "surface", 4.5],
  ["primary", "surfaceContainer", 4.5],
  ["error", "surface", 4.5],
  ["error", "surfaceContainer", 4.5],
  ["error", "surfaceContainerHighest", 4.5],
  ["outline", "surface", 3],
  ["outline", "surfaceContainer", 3],
];

const canvas = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });

/** The sRGB channels the browser paints for a role inside `parent`. */
function painted(role: ColorRole, parent: Element): number[] {
  const probe = document.createElement("i");
  probe.style.color = `var(${cssVariableNames[role]})`;
  parent.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  if (canvas === null) {
    throw new Error("Expected a 2D context");
  }
  canvas.fillStyle = color;
  canvas.fillRect(0, 0, 1, 1);
  return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
}

function luminance(channels: number[]): number {
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: number[], second: number[]): number {
  const [light = 0, dark = 0] = [luminance(first), luminance(second)].toSorted((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

function hex(channels: number[]): string {
  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function append(className: string, seed = "", parent: Element = document.body): HTMLElement {
  const element = document.createElement("div");
  element.className = className;
  element.style.setProperty("--qui-seed", seed);
  parent.append(element);
  return element;
}

describe("the theme", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("style");
    document.body.replaceChildren();
  });

  it("sets every role", () => {
    const style = getComputedStyle(document.documentElement);

    for (const role of colorRoles) {
      expect(style.getPropertyValue(cssVariableNames[role]), role).not.toBe("");
    }
  });

  it.each(["", "dark"])("keeps contrast for any seed (class: '%s')", (className) => {
    for (const seed of SEEDS) {
      const element = append(`qui-theme ${className}`, seed);
      for (const [foreground, background, ratio] of PAIRS) {
        expect(
          contrast(painted(foreground, element), painted(background, element)),
          `${seed} ${foreground} on ${background}`,
        ).toBeGreaterThanOrEqual(ratio);
      }
    }
  });

  it("switches to dark for part of a page, without a theme class", () => {
    const dark = append("dark");

    expect(hex(painted("surface", document.body))).toBe("#e9e9e9");
    expect(hex(painted("surface", dark))).toBe("#1e1e1e");
    expect(painted("primary", dark)).not.toEqual(painted("primary", document.body));
  });

  it("follows the seed on the document, or on a themed part of it", () => {
    const initial = painted("primary", document.body);
    const part = append("qui-theme", "#b4481e");

    expect(painted("primary", part)).not.toEqual(initial);
    expect(painted("primary", document.body)).toEqual(initial);

    document.documentElement.style.setProperty("--qui-seed", "#2b4fc4");
    expect(painted("primary", document.body)).not.toEqual(initial);
  });

  it("keeps a grey seed grey", () => {
    const [red = 0, green = 0, blue = 0] = painted("primary", append("qui-theme", "#808080"));

    expect(Math.max(red, green, blue) - Math.min(red, green, blue)).toBeLessThanOrEqual(1);
  });

  it("reaches components, and a role set on part of the page wins", () => {
    const part = append("");
    part.style.setProperty(cssVariableNames.primary, "rgb(1, 2, 3)");
    const button = document.createElement("qui-button");
    part.append(button);
    const probe = document.createElement("i");
    probe.style.color = "var(--colors-primary)";
    button.shadowRoot?.append(probe);

    expect(getComputedStyle(probe).color).toBe("rgb(1, 2, 3)");
  });
});
