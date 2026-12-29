import { createPreactTypes } from "@stencil/types-output-target";
import { describe, expect, it } from "vitest";

import { fixPreactTypes } from "./preact-types";

type Components = Parameters<typeof createPreactTypes>[0]["components"];

const event = (name: string) => ({
  name,
  complexType: { original: "void", references: {} },
  docs: { text: "" },
});

const declarations = fixPreactTypes(
  createPreactTypes({
    components: [
      {
        tagName: "qui-alpha",
        properties: [],
        events: [event("checkedchange"), event("openChange")],
      },
      { tagName: "qui-beta", properties: [], events: [] },
    ] as unknown as Components,
    stencilPackageName: "@acme/qui",
  }),
);

describe("fixPreactTypes", () => {
  it("uses the exact custom event names", () => {
    expect(declarations).toContain("'oncheckedchange'");
    expect(declarations).toContain("'onopenChange'");
    expect(declarations).not.toMatch(/'on[A-Z]/u);
  });

  it("uses the top-level HTMLAttributes type", () => {
    expect(declarations).toContain("import type { HTMLAttributes } from 'preact';");
    expect(declarations).toContain("'qui-beta': HTMLAttributes<HTMLQuiBetaElement>");
    expect(declarations).not.toContain("JSX.HTMLAttributes");
  });
});
