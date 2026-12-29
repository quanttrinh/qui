import { afterAll, beforeAll } from "vitest";

import componentCss from "./.stencil-test/build/styles.css?inline";
import themeCss from "./.stencil-test/build/theme.css?inline";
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
  await import("./.stencil-test/build/qui.esm.js");
});
