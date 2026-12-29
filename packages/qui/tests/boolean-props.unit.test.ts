import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const sources = fileURLToPath(new URL("../src/components", import.meta.url));
/** Unset means the component manages itself, so only these may be neither on nor off. */
const THREE_STATE = new Set(["open", "checked"]);
const PROP =
  /@Prop\([^)]*\)\s+(?<name>\w+)(?<mark>[?!]?)(?::\s*(?<type>[^=;]+?))?(?:\s*=\s*(?<initial>[^;]+))?;/gu;

it("has only boolean props that HTML can turn on and off by presence", () => {
  const code = globSync("**/*.{ts,tsx}", { cwd: sources, exclude: ["**/*.test.*"] })
    .map((file) => readFileSync(`${sources}/${file}`, "utf8"))
    .join("\n");
  const props = Array.from(
    code.matchAll(PROP),
    ({ groups }) => groups as { name: string; type?: string; initial?: string },
  );
  const booleans = props.filter(
    ({ initial, type }) =>
      /\bboolean\b/u.test(type ?? "") || /^(?:true|false)$/u.test(initial ?? ""),
  );
  const wrong = booleans.filter(
    ({ initial, name, type }) =>
      initial !== "false" && !(THREE_STATE.has(name) && type === "boolean"),
  );

  expect(booleans.length).toBeGreaterThan(40);
  expect(wrong).toEqual([]);
});
