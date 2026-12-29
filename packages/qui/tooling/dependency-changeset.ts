import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

type Dependencies = Record<string, string>;
type Manifest = { dependencies: Dependencies; devDependencies: Dependencies };

const MANIFEST = "packages/qui/package.json";

const run = (command: string, args: string[]): string =>
  execFileSync(command, args, { encoding: "utf8" });

/** Panda is a dev dependency, but it generates the published CSS and helpers. */
export function publishedDependencies(manifest: Manifest): Dependencies {
  const panda = Object.entries(manifest.devDependencies).filter(([name]) =>
    name.startsWith("@pandacss/"),
  );
  return { ...manifest.dependencies, ...Object.fromEntries(panda) };
}

/** One line for each dependency whose range changed. Adding or removing one needs its own changeset. */
export function updatedDependencies(before: Dependencies, after: Dependencies): string[] {
  return Object.entries(after)
    .filter(([name, range]) => name in before && before[name] !== range)
    .map(([name, range]) => `- Update \`${name}\` from \`${before[name]}\` to \`${range}\``);
}

/** Renovate does not write changesets, so this adds one for its updates since the last release. */
if (import.meta.main) {
  const release = run("git", ["log", "--format=%H", "--grep=^chore: version packages", "-n", "1"]);
  if (release !== "") {
    const read = (json: string): Dependencies =>
      publishedDependencies(JSON.parse(json) as Manifest);
    const updates = updatedDependencies(
      read(run("git", ["show", `${release.trim()}:${MANIFEST}`])),
      read(readFileSync(MANIFEST, "utf8")),
    );
    if (updates.length > 0) {
      const message = ["Update dependencies.", "", ...updates].join("\n");
      run("changeset", ["add", "--patch", "@quanttrinh/qui", "--message", message]);
    }
  }
}
