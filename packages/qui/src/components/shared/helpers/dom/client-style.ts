import { Build } from "@stencil/core";

/** Inline styles for the browser only, because a strict `style-src` blocks them in server-rendered HTML. */
export function clientStyle(style: Record<string, string>): Record<string, string> | undefined {
  return Build.isBrowser ? style : undefined;
}
