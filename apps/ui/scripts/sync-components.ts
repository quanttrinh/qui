/**
 * Copy the built component modules into public/standalone so the control
 * plane's modulepreload links resolve. The final v5 build will emit these
 * directly into the app's public directory instead.
 */
import { cp, mkdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const quiPackage = require.resolve("@quanttrinh/qui/package.json");
const source = join(dirname(quiPackage), "dist", "standalone");
const target = join(import.meta.dirname, "..", "public", "standalone");

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(source, target, { recursive: true });

const styled = join(dirname(quiPackage), "styled-system");
const publicDir = join(import.meta.dirname, "..", "public");
await cp(join(styled, "styles.css"), join(publicDir, "styles.css"));
await cp(join(styled, "theme.css"), join(publicDir, "theme.css"));
console.log(`synced ${source} -> ${target} and Panda CSS -> ${publicDir}`);
