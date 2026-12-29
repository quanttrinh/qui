import { afterAll, beforeAll } from "vitest";

import componentCss from "./dist/assets/styles.css?inline";
import themeCss from "./dist/assets/theme.css?inline";
import { setQuiStylesHref } from "./src/utilities/styles/index.js";

const documentStyles = document.createElement("style");
documentStyles.textContent = `${themeCss}\n${componentCss}`;
document.head.append(documentStyles);

// Components link stylesheets by URL, so expose the injected CSS as a blob URL.
const shadowStylesUrl = URL.createObjectURL(new Blob([componentCss], { type: "text/css" }));
setQuiStylesHref(shadowStylesUrl);

afterAll(() => {
  URL.revokeObjectURL(shadowStylesUrl);
});

/** Imported after Vitest starts, so `@stencil/vitest` can instrument component registration. */
beforeAll(async () => {
  const library: Record<string, unknown> = await import("./dist/standalone/index.js");
  for (const [name, define] of Object.entries(library)) {
    if (name.startsWith("defineCustomElement")) {
      (define as () => void)();
    }
  }
});
