import { DynamicColor, MaterialDynamicColors } from "@material/material-color-utilities";
import { describe, expect, it } from "vitest";

import { colorRoles } from "./color-roles";

/** Library roles qui leaves out: palette key colors are inputs, and accent `*Dim` roles are 2025-only. */
const EXCLUDED_ROLE = /PaletteKeyColor$|^(?:primary|secondary|tertiary|error)Dim$/u;

describe("colorRoles", () => {
  it("matches the Material color utilities role methods", () => {
    const materialColors = new MaterialDynamicColors();
    const libraryRoles = Object.getOwnPropertyNames(MaterialDynamicColors.prototype).filter(
      (name) => {
        const role: unknown = Reflect.get(materialColors, name);
        return (
          name !== "constructor" &&
          !EXCLUDED_ROLE.test(name) &&
          typeof role === "function" &&
          role.length === 0 &&
          Reflect.apply(role, materialColors, []) instanceof DynamicColor
        );
      },
    );

    expect([...colorRoles].toSorted()).toEqual(libraryRoles.toSorted());
  });
});
