/**
 * SSR rendering service for the control plane.
 *
 * Skeleton: wraps the built @quanttrinh/qui hydrate module and adds the
 * per-page metadata the UI needs (rendered component tags + modulepreload
 * links). The v5 migration will swap the import to @quanttrinh/qui/ssr and
 * use streamToString/reuseWindow; the public shape stays the same.
 */
import { normalizeComponentTags } from "@quanttrinh/qui/internal";
import { renderToString } from "@quanttrinh/qui/ssr";
import { withShadowStylesheet } from "@quanttrinh/qui/ssr-styles";

export interface RenderOptions {
  /** Public URL of the single combined component stylesheet. */
  stylesHref?: string | string[];
  /** Base path for standalone component modules. */
  moduleBase?: string;
  /** CSP nonce forwarded to generated stylesheet links. */
  nonce?: string;
  title?: string;
}

export interface RenderResult {
  html: string;
  components: string[];
  preloads: string[];
  diagnostics: unknown[];
  hydratedCount: number;
}

const DEFAULT_MODULE_BASE = "/standalone/";

async function render(
  markup: string,
  options: RenderOptions,
  fullDocument: boolean,
): Promise<RenderResult> {
  const renderOptions = withShadowStylesheet({
    href: options.stylesHref ?? ["/styles.css"],
    nonce: options.nonce,
  });
  const rendered = await renderToString(markup, {
    ...renderOptions,
    fullDocument,
    // v5: reuse the mock window across build-time page renders.
    reuseWindow: true,
    ...(options.title ? { title: options.title } : {}),
  });

  const components = normalizeComponentTags(
    (rendered.components ?? []).map((component: { tag: string }) => component.tag),
  );
  const base = options.moduleBase ?? DEFAULT_MODULE_BASE;
  const preloads = components.map((tag) => `<link rel="modulepreload" href="${base}${tag}.js">`);

  return {
    html: rendered.html ?? "",
    components,
    preloads,
    diagnostics: rendered.diagnostics ?? [],
    hydratedCount: rendered.hydratedCount ?? 0,
  };
}

/** Render a fragment for API consumers. */
export function renderFragment(markup: string, options: RenderOptions = {}): Promise<RenderResult> {
  return render(markup, options, false);
}

/** Render a complete page and inject modulepreload links into <head>. */
export async function renderPage(html: string, options: RenderOptions = {}): Promise<RenderResult> {
  const result = await render(html, options, true);
  const withPreloads = result.preloads.length
    ? result.html.replace("</head>", `${result.preloads.join("")}</head>`)
    : result.html;
  return { ...result, html: withPreloads };
}
