// Vite's `?inline` CSS imports, used by the browser test setup.
declare module "*.css?inline" {
  const css: string;
  export default css;
}
