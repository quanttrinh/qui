import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

/** `1.0.0-rc.0` publishes under `rc`, so a prerelease never becomes `latest`. */
export function distTag(version: string): string {
  return /-([a-z]+)/i.exec(version)?.[1] ?? "latest";
}

if (import.meta.main) {
  const manifest = readFileSync("packages/qui/package.json", "utf8");
  const { version } = JSON.parse(manifest) as { version: string };
  execFileSync("aube", ["-r", "publish", "--no-git-checks", "--tag", distTag(version)], {
    stdio: "inherit",
  });
}
