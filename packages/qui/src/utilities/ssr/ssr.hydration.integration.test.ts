/// <reference types="node" />

import type { Browser, BrowserType, Page } from "playwright";

import { once } from "node:events";
import { readdir, readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { chromium, firefox, webkit } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { loadHydrate } from "../../../tests/test-utils/hydrate";
import { withShadowStylesheet } from "./index";

const { join } = path;
const repoRoot = join(import.meta.dirname, "../../..");
const distRoot = join(repoRoot, "dist");
const serverFiles = new Map<string, { contentType: string; file: string }>([
  ["/styles.css", { contentType: "text/css", file: join(distRoot, "assets/styles.css") }],
]);
const serverFileContents = new Map<string, Buffer>();

/** Components whose `globalStyle` hides slotted content before definition. */
const UNDEFINED_CONTENT_TAGS = [
  "qui-accordion-content",
  "qui-combobox",
  "qui-dialog",
  "qui-popover",
  "qui-select",
  "qui-tab-panel",
];

const engines: { name: string; type: BrowserType }[] = [
  { name: "chromium", type: chromium },
  { name: "firefox", type: firefox },
  { name: "webkit", type: webkit },
];

const fieldMarkup = `<qui-field id="email" required>
  <qui-field-label>Email</qui-field-label>
  <qui-input input-type="email"></qui-input>
  <qui-field-helper-text>We never share it.</qui-field-helper-text>
</qui-field>`;

const compositeMarkup = `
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
`;

/** Controls whose size depends on a prop or on their text. */
const sizedMarkup = `
  <qui-otp-input code-length="8"></qui-otp-input>
  <qui-textarea resize="auto" rows="7"></qui-textarea>
  <qui-textarea resize="auto" rows="2" default-value="1&#10;2&#10;3&#10;4&#10;5"></qui-textarea>
  <qui-textarea resize="auto" rows="2" max-rows="3" default-value="1&#10;2&#10;3&#10;4&#10;5"></qui-textarea>
  <qui-slider min="0" max="10" value="4"></qui-slider>
`;

const undefinedCompositeMarkup = `${compositeMarkup}
  <qui-button>Visible</qui-button>
  <style>qui-select { display: block; }</style>
`;

let server: http.Server | undefined;
let origin: string;
let buttonHtml: string;
let fieldHtml: string;
let iconButtonHtml: string;
let compositeHtml: string;
let sizedHtml: string;
let diagnostics: unknown[] = [];

function buildPage(hydrate: boolean, content = buttonHtml): string {
  return `<!doctype html><html><head>
<link rel="stylesheet" href="/styles.css" data-qui-styles>
</head><body>
${content}
${hydrate ? '<script type="module" src="/standalone/loader.js"></script>' : ""}
</body></html>`;
}

function serveHtml(response: http.ServerResponse, hydrate: boolean, content = buttonHtml): void {
  response.writeHead(200, { "content-type": "text/html" });
  response.end(buildPage(hydrate, content));
}

function serveFile(response: http.ServerResponse, file: string, contentType: string): void {
  const data = serverFileContents.get(file);
  if (data === undefined) {
    response.writeHead(404);
    response.end("not found");
    return;
  }
  response.writeHead(200, { "content-type": contentType });
  response.end(data);
}

function serveStatic(response: http.ServerResponse, url: string | undefined): boolean {
  const entry = url === undefined ? undefined : serverFiles.get(url);
  if (entry !== undefined) {
    serveFile(response, entry.file, entry.contentType);
    return true;
  }

  if (url?.startsWith("/standalone/") && url.endsWith(".js")) {
    serveFile(response, join(distRoot, url.slice(1)), "text/javascript");
    return true;
  }

  return false;
}

function serveNamedPage(response: http.ServerResponse, url: string | undefined): boolean {
  if (url === "/icon-button") {
    serveHtml(response, true, iconButtonHtml);
    return true;
  }
  if (url === "/composite") {
    serveHtml(response, false, compositeHtml);
    return true;
  }
  if (url === "/composite-undefined") {
    serveHtml(response, false, undefinedCompositeMarkup);
    return true;
  }
  return false;
}

function handleRequest(request: http.IncomingMessage, response: http.ServerResponse): void {
  if (request.url === "/") {
    serveHtml(response, false);
    return;
  }
  if (request.url === "/hydrated") {
    serveHtml(response, true);
    return;
  }
  if (request.url === "/field") {
    serveHtml(response, true, fieldHtml);
    return;
  }
  if (serveNamedPage(response, request.url)) {
    return;
  }
  if (serveStatic(response, request.url)) {
    return;
  }

  response.writeHead(404);
  response.end("not found");
}

async function preloadBuildFiles(directory: string): Promise<void> {
  const entries = await readdir(directory, { withFileTypes: true });
  await Promise.all(
    entries.map(async (entry) => {
      const file = join(directory, entry.name);
      if (entry.isDirectory()) {
        await preloadBuildFiles(file);
        return;
      }
      if (entry.name.endsWith(".js")) {
        serverFileContents.set(file, await readFile(file));
      }
    }),
  );
}

async function startServer(): Promise<void> {
  await Promise.all([
    ...[...serverFiles.values()].map(async (entry) => {
      serverFileContents.set(entry.file, await readFile(entry.file));
    }),
    preloadBuildFiles(join(distRoot, "standalone")),
  ]);
  server = http.createServer(handleRequest);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("Expected a TCP server address");
  }
  origin = `http://127.0.0.1:${address.port}`;
}

async function buttonMetrics(page: Page): Promise<{ background: string; height: string }> {
  const metrics = await page.evaluate(() => {
    const button = document.querySelector("qui-button");
    const internal = button?.shadowRoot?.querySelector("button");
    if (internal == null) {
      throw new Error("Expected the shadow button");
    }
    const styles = getComputedStyle(internal);
    return { background: styles.backgroundColor, height: styles.height };
  });
  return metrics;
}

async function controlSizes(
  page: Page,
): Promise<
  { width: number; height: number; text: string | undefined; fillWidth: number | undefined }[]
> {
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll("qui-otp-input, qui-slider, qui-textarea")].map((host) => {
      const slider = host.localName === "qui-slider";
      const box = host.shadowRoot
        ?.querySelector(slider ? "[part=track]" : "[part=control]")
        ?.getBoundingClientRect();
      const fill = slider
        ? host.shadowRoot?.querySelector("[part=fill]")?.getBoundingClientRect()
        : undefined;
      return {
        width: Math.round(box?.width ?? 0),
        height: Math.round(box?.height ?? 0),
        text: host.shadowRoot?.querySelector("textarea")?.value,
        fillWidth: fill === undefined ? undefined : Math.round(fill.width),
      };
    }),
  );
  return sizes;
}

async function waitForShadowStylesheet(page: Page, tagName: string): Promise<void> {
  await page.waitForFunction((tag) => {
    const root = document.querySelector(tag)?.shadowRoot;
    if (root === null || root === undefined) {
      return false;
    }
    if (root.adoptedStyleSheets.length > 0) {
      return true;
    }
    const link = root.querySelector<HTMLLinkElement>("link[data-qui-styles]");
    return link !== null && link.sheet !== null;
  }, tagName);
}

async function waitForFieldAria(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const input = document
      .querySelector("qui-field")
      ?.querySelector("qui-input")
      ?.shadowRoot?.querySelector("input");
    if (input == null) {
      return false;
    }
    const reflected: unknown = Reflect.get(input, "ariaLabelledByElements");
    return (
      (Array.isArray(reflected) && reflected.length > 0) || input.hasAttribute("aria-labelledby")
    );
  });
}

async function hostDisplays(page: Page, tags: readonly string[]): Promise<Record<string, string>> {
  const displays = await page.evaluate(
    (names) =>
      Object.fromEntries(
        names.map((tag) => {
          const element = document.querySelector(tag);
          if (element === null) {
            throw new TypeError(`Missing ${tag}`);
          }
          return [tag, getComputedStyle(element).display];
        }),
      ),
    tags,
  );
  return displays;
}

interface AxNode {
  ignored?: boolean;
  role?: { value?: string };
  name?: { value?: string };
  description?: { value?: string };
}

/** Reads the browser accessibility tree through the Chromium DevTools protocol. */
async function accessibilityTree(page: Page): Promise<AxNode[]> {
  const client = await page.context().newCDPSession(page);
  try {
    const result = (await client.send("Accessibility.getFullAXTree")) as { nodes?: AxNode[] };
    return result.nodes ?? [];
  } finally {
    await client.detach();
  }
}

beforeAll(async () => {
  const { renderToString } = await loadHydrate();
  const [buttonResult, fieldResult, iconButtonResult, compositeResult, sizedResult] =
    await Promise.all([
      renderToString(
        '<qui-button variant="filled">Save</qui-button>',
        withShadowStylesheet({ href: "/styles.css" }, { fullDocument: false }),
      ),
      renderToString(
        fieldMarkup,
        withShadowStylesheet({ href: "/styles.css" }, { fullDocument: false }),
      ),
      renderToString(
        '<qui-button icon-only accessible-label="Add"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z"></path></svg></qui-button>',
        withShadowStylesheet({ href: "/styles.css" }, { fullDocument: false }),
      ),
      renderToString(
        compositeMarkup,
        withShadowStylesheet({ href: "/styles.css" }, { fullDocument: false }),
      ),
      renderToString(
        sizedMarkup,
        withShadowStylesheet({ href: "/styles.css" }, { fullDocument: false }),
      ),
    ]);
  buttonHtml = buttonResult.html;
  fieldHtml = fieldResult.html;
  iconButtonHtml = iconButtonResult.html;
  compositeHtml = compositeResult.html;
  sizedHtml = sizedResult.html;
  diagnostics = [buttonResult, fieldResult, iconButtonResult, compositeResult, sizedResult].flatMap(
    (result) => result.diagnostics,
  );
  await startServer();
}, 15_000);

it("renders the fixtures without diagnostics", () => {
  expect(diagnostics).toEqual([]);
});

afterAll(async () => {
  if (server !== undefined) {
    server.close();
    await once(server, "close");
    server = undefined;
  }
});

describe.each(engines)("shadow DOM hydration in $name", ({ type }) => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await type.launch({ headless: true });
  }, 30_000);

  afterAll(async () => {
    await browser.close();
  });

  it("styles DSD content before custom elements are defined", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`${origin}/`, { waitUntil: "load" });
      const metrics = await buttonMetrics(page);
      expect(metrics.height).toBe("40px");
      expect(metrics.background).not.toBe("rgba(0, 0, 0, 0)");
    } finally {
      await page.close();
    }
  }, 15_000);

  it("keeps SSR composite hosts visible before the client bundle runs", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`${origin}/composite`, { waitUntil: "load" });
      const state = await page.evaluate(
        (tags) => ({
          defined: tags.every((tag) => customElements.get(tag) !== undefined),
          displays: Object.fromEntries(
            tags.map((tag) => {
              const element = document.querySelector(tag);
              if (element === null) {
                throw new TypeError(`Missing ${tag}`);
              }
              return [tag, getComputedStyle(element).display];
            }),
          ),
        }),
        UNDEFINED_CONTENT_TAGS,
      );

      expect(state.defined).toBe(false);
      expect(Object.values(state.displays)).not.toContain("none");
    } finally {
      await page.close();
    }
  }, 15_000);

  it("hides only undefined targeted hosts, even against host display styles", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`${origin}/composite-undefined`, { waitUntil: "load" });
      const displays = await hostDisplays(page, [...UNDEFINED_CONTENT_TAGS, "qui-button"]);
      const allUndefined = await page.evaluate(
        (tags) => tags.every((tag) => customElements.get(tag) === undefined),
        UNDEFINED_CONTENT_TAGS,
      );

      expect(allUndefined).toBe(true);
      for (const tag of UNDEFINED_CONTENT_TAGS) {
        expect(displays[tag]).toBe("none");
      }
      expect(displays["qui-button"]).not.toBe("none");
    } finally {
      await page.close();
    }
  }, 15_000);

  it("styles client-rendered components under a CSP that needs a nonce", async () => {
    const page = await browser.newPage();
    try {
      await page.route(`${origin}/csp`, (route) =>
        route.fulfill({
          contentType: "text/html",
          headers: { "content-security-policy": "style-src 'nonce-abc'" },
          body: `<!doctype html><link rel="stylesheet" href="/styles.css" nonce="abc" data-qui-styles>
            <qui-button>Save</qui-button>
            <script type="module" src="/standalone/loader.js"></script>`,
        }),
      );
      await page.goto(`${origin}/csp`);
      await waitForShadowStylesheet(page, "qui-button");

      expect((await buttonMetrics(page)).height).toBe("40px");
    } finally {
      await page.close();
    }
  }, 15_000);

  it("keeps sizes and text when JavaScript loads, under a strict CSP", async () => {
    const page = await browser.newPage();
    const violations: string[] = [];
    page.on("console", (message) => {
      if (/content.security.policy/iu.test(message.text())) {
        violations.push(message.text());
      }
    });
    await page.route(`${origin}/sized`, (route) =>
      route.fulfill({
        contentType: "text/html",
        headers: { "content-security-policy": "style-src 'self'" },
        body: buildPage(false, sizedHtml),
      }),
    );
    try {
      await page.goto(`${origin}/sized`);
      const before = await controlSizes(page);
      // Eight cells of 44px and a border.
      expect(before[0]?.width).toBe(353);

      await page.addScriptTag({ type: "module", url: "/standalone/loader.js" });
      await page.waitForFunction(() =>
        [
          ...document.querySelectorAll<HTMLQuiTextareaElement>(
            "qui-otp-input, qui-slider, qui-textarea",
          ),
        ].every((host) => "getValue" in host),
      );
      await page.evaluate(() =>
        Promise.all(
          [
            ...document.querySelectorAll<HTMLQuiTextareaElement>(
              "qui-otp-input, qui-slider, qui-textarea",
            ),
          ].map((host) => host.componentOnReady()),
        ),
      );

      expect(await controlSizes(page)).toEqual(before);
      expect(violations).toEqual([]);
    } finally {
      await page.close();
    }
  }, 15_000);

  it("exposes the button by role and name", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`${origin}/hydrated`, { waitUntil: "load" });
      await page.waitForFunction(() => customElements.get("qui-button") !== undefined);
      await waitForShadowStylesheet(page, "qui-button");

      expect(await page.getByRole("button", { name: "Save" }).count()).toBe(1);
    } finally {
      await page.close();
    }
  }, 15_000);

  it("names an icon-only button from its accessible label", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`${origin}/icon-button`, { waitUntil: "load" });
      await page.waitForFunction(() => customElements.get("qui-button") !== undefined);
      await waitForShadowStylesheet(page, "qui-button");

      expect(await page.getByRole("button", { name: "Add" }).count()).toBe(1);
    } finally {
      await page.close();
    }
  }, 15_000);

  it("keeps overflow items inline when the shadow stylesheet loads late", async () => {
    const page = await browser.newPage();
    try {
      await page.route(`${origin}/styles.css`, async (route) => {
        await new Promise((resolve) => {
          setTimeout(resolve, 200);
        });
        await route.continue();
      });
      await page.route(`${origin}/late-styles`, (route) =>
        route.fulfill({
          contentType: "text/html",
          body: `<!doctype html><html><head>
<link rel="stylesheet" href="/styles.css" data-qui-styles>
</head><body>
<div style="width: 316px">
  <qui-overflow collapse="all">
    <qui-button slot="trigger" variant="text" size="sm" icon-only accessible-label="Actions">•••</qui-button>
    <qui-button variant="text" size="sm">Edit</qui-button>
    <qui-button variant="text" size="sm">Sign out everywhere</qui-button>
    <hr />
    <qui-button variant="text" size="sm">Delete</qui-button>
  </qui-overflow>
</div>
<script type="module" src="/standalone/loader.js"></script>
</body></html>`,
        }),
      );

      await page.goto(`${origin}/late-styles`);
      await page.waitForFunction(() =>
        document
          .querySelector("qui-overflow")
          ?.shadowRoot?.querySelector("[part=root]")
          ?.hasAttribute("data-measured"),
      );
      const slots = await page.evaluate(() => {
        const host = document.querySelector("qui-overflow");
        return [...(host?.children ?? [])].map((child) => child.getAttribute("slot"));
      });
      expect(slots).toEqual(["trigger", null, null, null, null]);
    } finally {
      await page.close();
    }
  }, 15_000);

  it("retains the link and does not duplicate content after hydration", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`${origin}/hydrated`, { waitUntil: "load" });
      await page.waitForFunction(() => customElements.get("qui-button") !== undefined);
      await waitForShadowStylesheet(page, "qui-button");

      const state = await page.evaluate(() => {
        const host = document.querySelector("qui-button");
        const root = host?.shadowRoot;
        return {
          links: root?.querySelectorAll('link[data-qui-styles=""]').length ?? 0,
          buttons: root?.querySelectorAll("button").length ?? 0,
          background:
            root?.querySelector("button") === null
              ? undefined
              : getComputedStyle(root?.querySelector("button") ?? document.body).backgroundColor,
        };
      });

      expect(state.links).toBe(1);
      expect(state.buttons).toBe(1);
      expect(state.background).not.toBe("rgba(0, 0, 0, 0)");
    } finally {
      await page.close();
    }
  }, 15_000);

  it("styles dynamically mounted components synchronously without extra stylesheet requests", async () => {
    const page = await browser.newPage();
    let styleRequests = 0;
    try {
      await page.route(`${origin}/styles.css`, async (route) => {
        styleRequests += 1;
        const response = await route.fetch();
        await route.fulfill({
          response,
          headers: { ...response.headers(), "cache-control": "no-cache" },
        });
      });
      await page.goto(`${origin}/hydrated`, { waitUntil: "load" });
      await page.waitForFunction(() => customElements.get("qui-button") !== undefined);
      await waitForShadowStylesheet(page, "qui-button");
      const requestsBeforeRoute = styleRequests;

      const result = await page.evaluate(async () => {
        const next = document.createElement("qui-button");
        next.textContent = "Next";
        document.body.append(next);
        await next.componentOnReady();
        const root = next.shadowRoot;
        const button = root?.querySelector("button");
        const style = button == null ? undefined : getComputedStyle(button);
        return {
          links: root?.querySelectorAll("link[data-qui-styles]").length ?? 0,
          adopted: root?.adoptedStyleSheets.length ?? 0,
          height: style?.height,
          background: style?.backgroundColor,
        };
      });

      expect(result.links).toBe(0);
      expect(result.adopted).toBe(1);
      expect(result.height).toBe("40px");
      expect(result.background).not.toBe("rgba(0, 0, 0, 0)");
      expect(styleRequests).toBe(requestsBeforeRoute);
    } finally {
      await page.close();
    }
  }, 15_000);
});

describe("Chromium accessibility tree", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch({ headless: true });
  }, 15_000);

  afterAll(async () => {
    await browser.close();
  });

  it("exposes the hydrated button by role and name", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`${origin}/hydrated`, { waitUntil: "load" });
      await page.waitForFunction(() => customElements.get("qui-button") !== undefined);
      await waitForShadowStylesheet(page, "qui-button");

      const nodes = await accessibilityTree(page);
      const button = nodes.find(
        (node) =>
          node.ignored !== true && node.role?.value === "button" && node.name?.value === "Save",
      );

      expect(button).toBeDefined();
    } finally {
      await page.close();
    }
  }, 15_000);

  it("exposes an icon-only button by role and name", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`${origin}/icon-button`, { waitUntil: "load" });
      await page.waitForFunction(() => customElements.get("qui-button") !== undefined);
      await waitForShadowStylesheet(page, "qui-button");

      const nodes = await accessibilityTree(page);
      const button = nodes.find(
        (node) =>
          node.ignored !== true && node.role?.value === "button" && node.name?.value === "Add",
      );

      expect(button).toBeDefined();
    } finally {
      await page.close();
    }
  }, 15_000);

  it("resolves a field label and helper text across shadow roots", async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`${origin}/field`, { waitUntil: "load" });
      await page.waitForFunction(
        () =>
          customElements.get("qui-field") !== undefined &&
          customElements.get("qui-input") !== undefined,
      );
      await waitForShadowStylesheet(page, "qui-input");
      await waitForFieldAria(page);

      const nodes = await accessibilityTree(page);
      const textbox = nodes.find(
        (node) =>
          node.ignored !== true && node.role?.value === "textbox" && node.name?.value === "Email",
      );

      expect(textbox).toBeDefined();
      expect(textbox?.description?.value).toBe("We never share it.");
    } finally {
      await page.close();
    }
  }, 15_000);
});
