import type { AstroComponentFactory } from "astro/runtime/server/index.js";

const live = import.meta.glob<AstroComponentFactory>("./examples/*.astro", {
  eager: true,
  import: "default",
});
const source = import.meta.glob<string>("./examples/*.astro", {
  eager: true,
  import: "default",
  query: "?raw",
});

export interface Example {
  name: string;
  title: string;
  Live: AstroComponentFactory;
  code: string;
}

function titleOf(name: string): string {
  const title = name.replaceAll("-", " ").replace(/^otp\b/u, "OTP");
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/** One example for each component, shown live and as code. */
export const examples: Example[] = Object.entries(live).map(([path, Live]) => {
  const name = path.slice("./examples/".length, -".astro".length);
  return { name, title: titleOf(name), Live, code: (source[path] ?? "").trim() };
});
