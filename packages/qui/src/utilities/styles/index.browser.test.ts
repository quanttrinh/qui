import { afterEach, describe, expect, it } from "vitest";

import {
  ensureShadowStylesheet,
  getQuiStylesHref,
  resetQuiStylesHref,
  setQuiStylesHref,
  STYLESHEET_SELECTOR,
} from "./index";

const cleanup: Element[] = [];

function host(): HTMLElement {
  const element = document.createElement("div");
  element.attachShadow({ mode: "open" }).append(document.createElement("span"));
  document.body.append(element);
  cleanup.push(element);
  return element;
}

function documentLink(href: string, nonce?: string): void {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.quiStyles = "";
  if (nonce !== undefined) {
    link.nonce = nonce;
  }
  document.head.append(link);
  cleanup.push(link);
}

function shadowHrefs(element: HTMLElement): (string | null)[] {
  return [...(element.shadowRoot?.querySelectorAll(STYLESHEET_SELECTOR) ?? [])].map((link) =>
    link.getAttribute("href"),
  );
}

// The browser test setup configures an href; start each case from the document.
afterEach(() => {
  for (const element of cleanup.splice(0)) {
    element.remove();
  }
});

describe("ensureShadowStylesheet", () => {
  it("copies the document's marked links into the shadow root", () => {
    const saved = getQuiStylesHref();
    resetQuiStylesHref();
    try {
      documentLink("/a.css", "abc");
      documentLink("/b.css");
      const element = host();
      ensureShadowStylesheet(element);

      expect(element.dataset.quiShadowStyles).toBe("");
      expect(shadowHrefs(element)).toEqual(["/a.css", "/b.css"]);
      expect(element.shadowRoot?.firstElementChild?.localName).toBe("link");
      expect(element.shadowRoot?.querySelector("link")?.nonce).toBe("abc");
    } finally {
      if (saved !== undefined) {
        setQuiStylesHref(saved);
      }
    }
  });

  it("prefers configured hrefs and does not add links twice", () => {
    const saved = getQuiStylesHref();
    setQuiStylesHref(["/x.css", "/x.css", ""]);
    try {
      const element = host();
      ensureShadowStylesheet(element);
      ensureShadowStylesheet(element);
      expect(shadowHrefs(element)).toEqual(["/x.css"]);
    } finally {
      if (saved === undefined) {
        resetQuiStylesHref();
      } else {
        setQuiStylesHref(saved);
      }
    }
  });

  it("only marks hosts without a shadow root", () => {
    const element = document.createElement("div");
    ensureShadowStylesheet(element);
    expect(element.dataset.quiShadowStyles).toBe("");
  });
});
