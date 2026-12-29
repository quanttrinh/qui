import { DynamicColor, MaterialDynamicColors } from "@material/material-color-utilities";
import { describe, expect, it } from "vitest";

import { colorRoles } from "./color-roles";

/**
 * Library roles qui does not expose: palette key colors are inputs rather
 * than surface roles, and the accent `*Dim` roles (`primaryDim`, ...) exist
 * only in the 2025 spec. `surfaceDim` and the `*FixedDim` roles are kept.
 */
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
