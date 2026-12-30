import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const collection = fileURLToPath(new URL("../dist/collection/components", import.meta.url));
const PROP =
  /^ {12}"(?<name>\w+)": \{\n(?:^ {16}.*\n)*?^ {16}"attribute": "(?<attribute>[^"]+)"/gmu;

it("names every attribute as the Astro types do, after its prop in kebab case", () => {
  const code = globSync("**/*.js", { cwd: collection })
    .map((file) => readFileSync(`${collection}/${file}`, "utf8"))
    .join("\n");
  const props = Array.from(
    code.matchAll(PROP),
    ({ groups }) => groups as { name: string; attribute: string },
  );
  const wrong = props.filter(
    ({ attribute, name }) =>
      attribute !== name.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`),
  );

  expect(props.length).toBeGreaterThan(100);
  expect(wrong).toEqual([]);
});
