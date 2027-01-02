import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { STYLESHEET_SELECTOR } from "../internal";
import { ensureShadowStylesheet, setQuiStylesHref } from "./index";

const cleanup: Element[] = [];
const blobUrls: string[] = [];

function host(): HTMLElement {
  const element = document.createElement("div");
  element.attachShadow({ mode: "open" }).append(document.createElement("span"));
  document.body.append(element);
  cleanup.push(element);
  return element;
}

function documentLink(href: string, nonce?: string): HTMLLinkElement {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.quiStyles = "";
  if (nonce !== undefined) {
    link.nonce = nonce;
  }
  document.head.append(link);
  cleanup.push(link);
  return link;
}

async function loadedDocumentLink(cssText: string): Promise<HTMLLinkElement> {
  const url = URL.createObjectURL(new Blob([cssText], { type: "text/css" }));
  blobUrls.push(url);
  const link = documentLink(url);
  await new Promise<void>((resolve, reject) => {
    if (link.sheet !== null) {
      resolve();
      return;
    }
    link.addEventListener("load", () => resolve(), { once: true });
    link.addEventListener("error", () => reject(new Error("Failed to load stylesheet")), {
      once: true,
    });
  });
  return link;
}

function shadowHrefs(element: HTMLElement): (string | null)[] {
  return [...(element.shadowRoot?.querySelectorAll(STYLESHEET_SELECTOR) ?? [])].map((link) =>
    link.getAttribute("href"),
  );
}

// The browser test setup marks its own stylesheet; set it aside per case.
let setupLinks: Element[] = [];

beforeEach(() => {
  setupLinks = [...document.head.querySelectorAll(STYLESHEET_SELECTOR)];
  for (const link of setupLinks) {
    link.remove();
  }
});

afterEach(() => {
  document.head.append(...setupLinks);
  for (const element of cleanup.splice(0)) {
    element.remove();
  }
  for (const url of blobUrls.splice(0)) {
    URL.revokeObjectURL(url);
  }
});

describe("ensureShadowStylesheet", () => {
  it("adopts a shared stylesheet synchronously when the document link is loaded", async () => {
    await loadedDocumentLink("span { color: rgb(12, 34, 56); }");
    const first = host();
    const second = host();

    ensureShadowStylesheet(first);
    ensureShadowStylesheet(second);

    expect(shadowHrefs(first)).toEqual([]);
    expect(first.shadowRoot?.adoptedStyleSheets).toHaveLength(1);
    expect(first.shadowRoot?.adoptedStyleSheets[0]).toBe(second.shadowRoot?.adoptedStyleSheets[0]);
    const span = first.shadowRoot?.querySelector("span");
    expect(span).not.toBeNull();
    expect(getComputedStyle(span as HTMLElement).color).toBe("rgb(12, 34, 56)");

    ensureShadowStylesheet(first);
    expect(first.shadowRoot?.adoptedStyleSheets).toHaveLength(1);
  });

  it("replaces its adopted sheet when the marked document link changes", async () => {
    await loadedDocumentLink("span { color: rgb(10, 20, 30); }");
    const element = host();
    ensureShadowStylesheet(element);
    const firstSheet = element.shadowRoot?.adoptedStyleSheets[0];

    const secondLink = await loadedDocumentLink("span { color: rgb(40, 50, 60); }");
    setQuiStylesHref(secondLink.href);
    ensureShadowStylesheet(element);

    expect(element.shadowRoot?.adoptedStyleSheets).toHaveLength(1);
    expect(element.shadowRoot?.adoptedStyleSheets[0]).not.toBe(firstSheet);
    const span = element.shadowRoot?.querySelector("span");
    expect(getComputedStyle(span as HTMLElement).color).toBe("rgb(40, 50, 60)");
  });

  it("flattens same-origin @import rules into the adopted stylesheet", async () => {
    const importedUrl = URL.createObjectURL(
      new Blob(["span { padding-inline-start: 14px; }"], { type: "text/css" }),
    );
    blobUrls.push(importedUrl);
    await loadedDocumentLink(
      `@layer reset, utilities;\n@import url("${importedUrl}") layer(utilities);\n@layer reset { span { padding-inline-start: 2px; } }`,
    );
    const element = host();
    ensureShadowStylesheet(element);

    expect(shadowHrefs(element)).toEqual([]);
    expect(element.shadowRoot?.adoptedStyleSheets).toHaveLength(1);
    const span = element.shadowRoot?.querySelector("span");
    expect(getComputedStyle(span as HTMLElement).paddingInlineStart).toBe("14px");
  });

  it("leaves an existing SSR shadow link untouched without double-adopting", async () => {
    const link = await loadedDocumentLink("span { color: rgb(12, 34, 56); }");
    const element = host();
    const ssrLink = link.cloneNode() as HTMLLinkElement;
    element.shadowRoot?.prepend(ssrLink);

    ensureShadowStylesheet(element);

    expect(shadowHrefs(element)).toEqual([link.href]);
    expect(element.shadowRoot?.adoptedStyleSheets).toHaveLength(0);
  });

  it("falls back to cloning the link with its settings when the sheet is not loaded yet", () => {
    const link = documentLink("/a.css", "abc");
    link.crossOrigin = "anonymous";
    link.integrity = "sha256-x";
    const element = host();
    ensureShadowStylesheet(element);

    const copy = element.shadowRoot?.querySelector("link");
    expect(shadowHrefs(element)).toEqual(["/a.css"]);
    expect(element.shadowRoot?.firstElementChild?.localName).toBe("link");
    expect(copy?.nonce).toBe("abc");
    expect(copy?.crossOrigin).toBe("anonymous");
    expect(copy?.integrity).toBe("sha256-x");
  });

  it("replaces the marked link and does not add copies twice", () => {
    const old = documentLink("/old.css");
    setQuiStylesHref("/x.css");
    expect(old.dataset.quiStyles).toBeUndefined();
    cleanup.push(...document.head.querySelectorAll(STYLESHEET_SELECTOR));
    const element = host();
    ensureShadowStylesheet(element);
    ensureShadowStylesheet(element);
    expect(shadowHrefs(element)).toEqual(["/x.css"]);
  });

  it("marks an existing unmarked document link instead of adding another", () => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.setAttribute("href", "/y.css");
    document.head.append(link);
    cleanup.push(link);

    setQuiStylesHref("/y.css");

    expect(document.head.querySelectorAll('link[href="/y.css"]')).toHaveLength(1);
    expect(link.dataset.quiStyles).toBe("");
  });

  it("does nothing without a shadow root or a marked link", () => {
    ensureShadowStylesheet(document.createElement("div"));
    const element = host();
    ensureShadowStylesheet(element);
    expect(shadowHrefs(element)).toEqual([]);
  });
});
