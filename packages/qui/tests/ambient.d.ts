// Vite's `?inline` CSS imports, used by the browser test setup.
declare module "*.css?inline" {
  const css: string;
  export default css;
}

// `stencil-test` writes the lazy loader here before Vitest starts.
declare module "*/.stencil-test/build/qui.esm.js";
