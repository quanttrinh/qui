/**
 * Test-only loader for the Stencil hydrate bundle.
 *
 * The bundle is produced by a Stencil build, so the import stays dynamic and
 * no module-level work happens when this helper is imported.
 */
import type { SerializeDocumentOptions, SsrFactoryOptions } from "@stencil/core/compiler";

/** The subset of the hydrate bundle used by the SSR tests. */
interface HydrateResult {
  html: string | null;
  diagnostics: unknown[];
}

interface RenderResult {
  html: string;
  diagnostics: unknown[];
}

interface HydrateWindow {
  document: Document;
}

export interface HydrateModule {
  createWindowFromHtml: (html: string, uniqueId: string) => HydrateWindow;
  ssrDocument: (document: Document, options?: Partial<SsrFactoryOptions>) => Promise<HydrateResult>;
  renderToString: (html: string, options?: SerializeDocumentOptions) => Promise<RenderResult>;
  streamToString: (html: string, options?: SerializeDocumentOptions) => AsyncIterable<unknown>;
}

/** Loads the built Stencil hydrate bundle. */
export async function loadHydrate(): Promise<HydrateModule> {
  const hydratePath = new URL("../../dist/ssr/index.js", import.meta.url).href;
  return (await import(hydratePath)) as HydrateModule;
}
