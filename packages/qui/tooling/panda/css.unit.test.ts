import { describe, expect, it } from "vitest";

import { splitLayerOrder } from "./css";

const SHARED_CSS = [
  "@layer reset, base, tokens, recipes, utilities;",
  "@layer recipes{@layer base, slots, variants, compound_variants;}",
  "@layer recipes.slots{@layer base, variants, compound_variants;}",
  "@layer reset{a{color:red}}",
  "@layer base{b{color:blue}}",
  "@layer tokens{:root{--color:red}}",
  "@layer utilities{.p_1{padding:1px}}",
].join("");

const ORDER_DECLARATIONS = [
  "@layer reset;",
  "@layer base;",
  "@layer tokens;",
  "@layer recipes;",
  "@layer utilities;",
].join("");

const PANDA_STATEMENT = "@layer reset, base, tokens, recipes, utilities;";

/** Stands in for Panda's `compiler.hasLayerDeclaration`. */
function isPandaLayerStatement(statement: string): boolean {
  return statement === PANDA_STATEMENT;
}

describe("splitLayerOrder", () => {
  it("replaces the root order declaration with individual declarations", () => {
    const { css, layerOrder } = splitLayerOrder(SHARED_CSS, isPandaLayerStatement);

    expect(layerOrder).toBe(ORDER_DECLARATIONS);

    expect(css).not.toContain("@layer reset, base, tokens, recipes, utilities;");
    expect(css.startsWith(ORDER_DECLARATIONS)).toBe(true);
    expect(css).toContain("@layer recipes{@layer base, slots, variants, compound_variants;}");
    expect(css).toContain("@layer recipes.slots{@layer base, variants, compound_variants;}");
  });

  it("establishes order even when a layer has no block", () => {
    const { css } = splitLayerOrder(
      "@layer reset, base, tokens, recipes, utilities;@layer reset{a{color:red}}@layer utilities{.p_1{padding:1px}}",
      isPandaLayerStatement,
    );

    expect(css.startsWith(ORDER_DECLARATIONS)).toBe(true);
    expect(css).not.toContain("@layer recipes{");
  });

  it("leaves layer statements Panda does not recognise untouched", () => {
    const reordered =
      "@layer utilities, recipes, tokens, base, reset;@layer utilities{.u{color:red}}";
    const extended =
      "@layer reset, base, tokens, recipes, utilities, custom;@layer utilities{.u{color:red}}";

    expect(splitLayerOrder(reordered, isPandaLayerStatement)).toEqual({
      css: reordered,
      layerOrder: "",
    });
    expect(splitLayerOrder(extended, isPandaLayerStatement)).toEqual({
      css: extended,
      layerOrder: "",
    });
  });

  it("leaves CSS without a Panda layer statement untouched", () => {
    const css = "@layer utilities{.u{}}@layer reset{.r{}}";

    expect(splitLayerOrder(css, isPandaLayerStatement)).toEqual({ css, layerOrder: "" });
  });
});
