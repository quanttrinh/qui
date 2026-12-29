import { expect, it } from "vitest";

import { publishedDependencies, updatedDependencies } from "./dependency-changeset";

it("lists only dependencies whose range changed", () => {
  const before = { kept: "^1.0.0", updated: "^1.0.0", removed: "^1.0.0" };
  const after = { kept: "^1.0.0", updated: "^2.0.0", added: "^1.0.0" };

  expect(updatedDependencies(before, after)).toEqual([
    "- Update `updated` from `^1.0.0` to `^2.0.0`",
  ]);
});

it("includes Panda but no other dev dependency", () => {
  const manifest = {
    dependencies: { runtime: "^1.0.0" },
    devDependencies: { "@pandacss/dev": "^2.0.0", vitest: "^5.0.0" },
  };

  expect(publishedDependencies(manifest)).toEqual({
    runtime: "^1.0.0",
    "@pandacss/dev": "^2.0.0",
  });
});
