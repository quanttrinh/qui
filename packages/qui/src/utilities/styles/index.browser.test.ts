import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { STYLESHEET_SELECTOR } from "../internal";
import { ensureShadowStylesheet, setQuiStylesHref } from "./index";

const cleanup: Element[] = [];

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
});

describe("ensureShadowStylesheet", () => {
  it("copies the document's marked link with its settings", () => {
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
