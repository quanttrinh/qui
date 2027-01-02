import { describe, expect, it } from "vitest";

import { loadHydrate } from "../../../tests/test-utils/hydrate";
import { withShadowStylesheet } from "./index";

const SHADOW_LINK = /<link[^>]*data-qui-styles[^>]*>/gu;
const INLINE_STYLE = /<style[^>]*>[^<]*\.d_inline-block/u;
const HOST_OPEN_TAG = /<qui-[a-z-]+(?=[\s>])[^>]*>/gu;
const HYDRATED_CLASS = /\bclass="(?:[^"]*\s)?hydrated(?:\s[^"]*)?"/u;
const HEAD_STYLESHEET = /<head[\s\S]*?<link[^>]*data-qui-styles[^>]*>/u;

const ALL_COMPONENTS = `
  <qui-accordion>
    <qui-accordion-item value="a">
      <qui-accordion-trigger>A</qui-accordion-trigger>
      <qui-accordion-content>Body</qui-accordion-content>
    </qui-accordion-item>
  </qui-accordion>
  <qui-button>Save</qui-button>
  <qui-card>
    <span slot="title">Title</span>
    <span slot="description">Description</span>
    Content
  </qui-card>
  <qui-checkbox>Check</qui-checkbox>
  <qui-combobox></qui-combobox>
  <qui-dialog>
    <qui-dialog-trigger slot="trigger">Open</qui-dialog-trigger>
      <qui-dialog-title>Title</qui-dialog-title>
      <qui-dialog-description>Description</qui-dialog-description>
      <qui-dialog-close>Close</qui-dialog-close>
      <qui-dialog-actions>Actions</qui-dialog-actions>
  </qui-dialog>
  <qui-field id="field">
    <qui-field-label>Label</qui-field-label>
    <qui-field-required-indicator>*</qui-field-required-indicator>
    <qui-input></qui-input>
    <qui-number-input></qui-number-input>
    <qui-otp-input></qui-otp-input>
    <qui-date-picker></qui-date-picker>
    <qui-time-picker></qui-time-picker>
    <qui-field-helper-text>Help</qui-field-helper-text>
    <qui-field-error-text>Error</qui-field-error-text>
  </qui-field>
  <qui-menu>
    <qui-button slot="trigger">Menu</qui-button>
    <qui-menu-item>Rename</qui-menu-item>
  </qui-menu>
  <qui-nav>
    <a href="/">Home</a>
    <qui-nav-group><span slot="label">More</span><div><qui-nav-item><a href="/a">A</a></qui-nav-item></div></qui-nav-group>
  </qui-nav>
  <qui-nav orientation="horizontal" overflow="partial">
    <qui-button slot="trigger" icon-only accessible-label="More">⋯</qui-button>
    <a href="/">Home</a>
    <a href="/a">About</a>
  </qui-nav>
  <qui-overflow>
    <qui-button slot="trigger" icon-only accessible-label="More">⋯</qui-button>
    <qui-button>Save</qui-button>
  </qui-overflow>
  <qui-popover>Popover</qui-popover>
  <qui-radio-group>
    <qui-radio value="a">A</qui-radio>
  </qui-radio-group>
  <qui-select>
    <qui-option value="a">A</qui-option>
  </qui-select>
  <qui-slider min="0" max="10" value="4"></qui-slider>
  <qui-switch>Switch</qui-switch>
  <qui-toggle-group value="a">
    <qui-toggle value="a">A</qui-toggle>
  </qui-toggle-group>
  <qui-tabs>
    <qui-tab-list>
      <qui-tab-trigger value="a">A</qui-tab-trigger>
    </qui-tab-list>
    <qui-tab-panel value="a">Panel</qui-tab-panel>
  </qui-tabs>
  <qui-textarea></qui-textarea>
`;

const ALL_COMPONENT_TAGS = [
  "qui-accordion",
  "qui-accordion-content",
  "qui-accordion-item",
  "qui-accordion-trigger",
  "qui-button",
  "qui-card",
  "qui-checkbox",
  "qui-combobox",
  "qui-date-picker",
  "qui-time-picker",
  "qui-dialog",
  "qui-dialog-actions",
  "qui-dialog-close",
  "qui-dialog-description",
  "qui-dialog-title",
  "qui-dialog-trigger",
  "qui-field",
  "qui-field-error-text",
  "qui-field-helper-text",
  "qui-field-label",
  "qui-field-required-indicator",
  "qui-input",
  "qui-menu",
  "qui-menu-item",
  "qui-nav",
  "qui-nav-group",
  "qui-nav-item",
  "qui-number-input",
  "qui-option",
  "qui-otp-input",
  "qui-overflow",
  "qui-popover",
  "qui-radio",
  "qui-radio-group",
  "qui-select",
  "qui-slider",
  "qui-switch",
  "qui-tab-list",
  "qui-tab-panel",
  "qui-tabs",
  "qui-tab-trigger",
  "qui-textarea",
  "qui-toggle",
  "qui-toggle-group",
] as const;

function shadowLinks(html: string): string[] {
  return [...html.matchAll(SHADOW_LINK)].map((match) => match[0]);
}

describe("shadow DOM SSR", () => {
  it("renders a DSD template with an external stylesheet link", async () => {
    const { renderToString } = await loadHydrate();
    const { html, diagnostics } = await renderToString(
      '<qui-button variant="filled">Save</qui-button>',
      withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
    );

    expect(diagnostics).toEqual([]);
    expect(html).toContain('<template shadowrootmode="open">');
    expect(html).toContain('href="/assets/qui.css"');
    expect(html).toContain("data-qui-styles");
    expect(html).toContain('<button part="button"');
    expect(html).not.toMatch(INLINE_STYLE);
  });

  it("renders no inline styles, which a strict CSP blocks", async () => {
    const { renderToString } = await loadHydrate();
    const { html } = await renderToString(
      ALL_COMPONENTS,
      withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
    );

    expect(html.match(/<[a-z][^>]* style="[^"]*"/gu)).toBeNull();
  });

  it("adds the document stylesheet link to full documents", async () => {
    const { renderToString } = await loadHydrate();
    const { html, diagnostics } = await renderToString(
      '<qui-button variant="filled">Save</qui-button>',
      withShadowStylesheet({ href: "/assets/qui.css" }),
    );

    expect(diagnostics).toEqual([]);
    expect(html).toMatch(HEAD_STYLESHEET);
    expect(shadowLinks(html).length).toBeGreaterThanOrEqual(2);
  });

  it("marks an existing document stylesheet link without duplicating it", async () => {
    const { renderToString } = await loadHydrate();
    const { html } = await renderToString(
      '<!doctype html><html><head><link rel="stylesheet" href="/assets/qui.css"></head><body><qui-button>Save</qui-button></body></html>',
      withShadowStylesheet({ href: "/assets/qui.css" }),
    );

    const head = html.slice(html.indexOf("<head"), html.indexOf("</head>"));
    expect([...head.matchAll(/<link[^>]*href="\/assets\/qui\.css"[^>]*>/gu)]).toHaveLength(1);
    expect(head).toContain("data-qui-styles");
  });

  it("applies a nonce to generated stylesheet links", async () => {
    const { renderToString } = await loadHydrate();
    const { html } = await renderToString(
      '<qui-button variant="filled">Save</qui-button>',
      withShadowStylesheet({ href: "/assets/qui.css", nonce: "test-nonce" }),
    );

    expect(html).toMatch(HEAD_STYLESHEET);
    expect([...html.matchAll(/nonce="test-nonce"/gu)].length).toBeGreaterThanOrEqual(2);
  });

  it("supports ssrDocument with the same style options", async () => {
    const { createWindowFromHtml, ssrDocument } = await loadHydrate();
    const window = createWindowFromHtml(
      '<!doctype html><html><head></head><body><qui-button variant="filled">Save</qui-button></body></html>',
      "ssr-document-test",
    );

    const { html, diagnostics } = await ssrDocument(window.document, {
      ...withShadowStylesheet({ href: "/assets/qui.css" }),
      serializeToHtml: true,
    });

    expect(diagnostics).toEqual([]);
    expect(html).toContain('<template shadowrootmode="open">');
    expect(html).toMatch(HEAD_STYLESHEET);
    expect(shadowLinks(html ?? "").length).toBeGreaterThanOrEqual(2);
  });

  it("can disable shadow root serialization", async () => {
    const { renderToString } = await loadHydrate();
    const { html } = await renderToString(
      '<qui-button variant="filled">Save</qui-button>',
      withShadowStylesheet({ href: "/assets/qui.css" }, { serializeShadowRoot: false }),
    );

    expect(html).not.toContain("shadowrootmode");
  });

  it("renders every component without diagnostics", async () => {
    const { renderToString } = await loadHydrate();
    const { html, diagnostics } = await renderToString(
      ALL_COMPONENTS,
      withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
    );

    expect(diagnostics).toEqual([]);
    for (const tag of ALL_COMPONENT_TAGS) {
      expect(html).toContain(`<${tag}`);
    }
  });

  it("draws slider fill and thumbs before JavaScript loads", async () => {
    const { renderToString } = await loadHydrate();
    const { html, diagnostics } = await renderToString(
      '<qui-slider min="0" max="10" range default-value="2" default-value-end="8"></qui-slider>',
      withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
    );

    expect(diagnostics).toEqual([]);
    expect(html).toContain('data-from="20"');
    expect(html).toContain('data-size="60"');
    expect(html).toContain('data-position="20"');
    expect(html).toContain('data-position="80"');
    expect(html).toContain('value="2"');
    expect(html).toContain('value="8"');
    expect(html.match(/<[a-z][^>]* style="[^"]*"/gu)).toBeNull();
  });

  it("formats a masked input value before JavaScript loads", async () => {
    const { renderToString } = await loadHydrate();
    const { html, diagnostics } = await renderToString(
      '<qui-input mask="###-###" value="123456"></qui-input>',
      withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
    );

    expect(diagnostics).toEqual([]);
    expect(html).toContain('value="123-456"');
  });

  it("pads slotted affixes in the server output", async () => {
    const { renderToString } = await loadHydrate();
    const suffixClass = async (content: string): Promise<string | undefined> => {
      const { html } = await renderToString(`<qui-number-input>${content}</qui-number-input>`);
      return /<span part="suffix" class="([^"]*)"/u.exec(html ?? "")?.[1];
    };

    expect(await suffixClass('<span slot="suffix">dB</span>')).toContain("pe_3");
    expect(await suffixClass("")).not.toContain("pe_3");
  });

  it("buffers streamToString into a single chunk", async () => {
    const { streamToString } = await loadHydrate();
    const chunks: string[] = [];

    for await (const chunk of streamToString(
      '<qui-button variant="filled">Save</qui-button>',
      withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
    )) {
      chunks.push(String(chunk));
    }

    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toContain('<template shadowrootmode="open">');
    expect(chunks[0]).toContain('href="/assets/qui.css"');
    expect(chunks[0]).toContain("data-qui-styles");
  });

  it("injects styles into nested shadow roots", async () => {
    const { renderToString } = await loadHydrate();
    const { html } = await renderToString(
      "<qui-field><qui-field-label>Email</qui-field-label><qui-input></qui-input></qui-field>",
      withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
    );

    expect(html).toContain('href="/assets/qui.css"');
    expect(shadowLinks(html).length).toBeGreaterThanOrEqual(3);
  });

  it("renders select, combobox, and pickers without nesting qui-popover", async () => {
    const { renderToString } = await loadHydrate();
    const { html, diagnostics } = await renderToString(
      `<qui-select><qui-option value="a">Apple</qui-option></qui-select>
       <qui-combobox></qui-combobox>
       <qui-date-picker></qui-date-picker>
       <qui-time-picker></qui-time-picker>`,
      withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
    );

    expect(diagnostics).toEqual([]);
    expect(html).not.toContain("<qui-popover");
  });

  it("marks hideable content hosts as hydrated in SSR output", async () => {
    const { renderToString } = await loadHydrate();
    const { html, diagnostics } = await renderToString(
      `
        <qui-popover>Popover</qui-popover>
        <qui-select><qui-option value="a">Apple</qui-option></qui-select>
        <qui-combobox></qui-combobox>
        <qui-dialog>
          <qui-dialog-trigger slot="trigger">Open</qui-dialog-trigger>
          Body
        </qui-dialog>
        <qui-tabs>
          <qui-tab-list><qui-tab-trigger value="a">A</qui-tab-trigger></qui-tab-list>
          <qui-tab-panel value="a">Panel</qui-tab-panel>
        </qui-tabs>
        <qui-accordion>
          <qui-accordion-item value="a">
            <qui-accordion-trigger>A</qui-accordion-trigger>
            <qui-accordion-content>Body</qui-accordion-content>
          </qui-accordion-item>
        </qui-accordion>
      `,
      withShadowStylesheet({ href: "/assets/qui.css" }, { fullDocument: false }),
    );

    expect(diagnostics).toEqual([]);
    const hosts = html.match(HOST_OPEN_TAG) ?? [];
    expect(hosts.length).toBeGreaterThan(0);
    for (const host of hosts) {
      expect(host).toMatch(HYDRATED_CLASS);
    }
  });
});
