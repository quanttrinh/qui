/**
 * SSR rendering service for the control plane.
 *
 * Wraps Stencil's SSR module and adds the per-page metadata the UI needs:
 * rendered component tags and modulepreload links.
 */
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

  const components = [...new Set(rendered.components.map((component) => component.tag))].toSorted();
  const base = options.moduleBase ?? DEFAULT_MODULE_BASE;
  const preloads = components.map((tag) => `<link rel="modulepreload" href="${base}${tag}.js">`);

  return {
    html: rendered.html ?? "",
    components,
    preloads,
    diagnostics: rendered.diagnostics,
    hydratedCount: rendered.hydratedCount,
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
