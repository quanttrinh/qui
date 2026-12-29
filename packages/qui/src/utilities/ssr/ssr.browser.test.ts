import { describe, expect, it } from "vitest";

import { SHADOW_STYLES_MARKER, STYLESHEET_SELECTOR } from "../internal";
import { injectDocumentStylesheet, injectShadowStylesheet, withShadowStylesheet } from "./index";

function blankDocument(): Document {
  return document.implementation.createHTMLDocument("ssr");
}

function styledHost(doc: Document, parent: ParentNode): ShadowRoot {
  const element = doc.createElement("div");
  element.setAttribute(SHADOW_STYLES_MARKER, "");
  parent.append(element);
  return element.attachShadow({ mode: "open" });
}

describe("injectDocumentStylesheet", () => {
  it("adds missing links and marks matching ones", () => {
    const doc = blankDocument();
    const existing = doc.createElement("link");
    existing.setAttribute("rel", "stylesheet");
    existing.setAttribute("href", "/a.css");
    doc.head.append(existing);

    injectDocumentStylesheet(doc, { href: ["/a.css", "/b.css"], nonce: "n" });

    const links = [...doc.head.querySelectorAll(STYLESHEET_SELECTOR)];
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/a.css", "/b.css"]);
    expect(links[1]?.getAttribute("nonce")).toBe("n");
  });

  it("uses the document CSP nonce by default", () => {
    const doc = blankDocument();
    const meta = doc.createElement("meta");
    meta.setAttribute("name", "csp-nonce");
    meta.setAttribute("content", "meta-nonce");
    doc.head.append(meta);

    injectDocumentStylesheet(doc, { href: "/a.css" });
    expect(doc.querySelector(STYLESHEET_SELECTOR)?.getAttribute("nonce")).toBe("meta-nonce");
  });
});

describe("injectShadowStylesheet", () => {
  it("links nested styled roots and skips unmarked ones", () => {
    const doc = blankDocument();
    const outer = styledHost(doc, doc.body);
    const inner = styledHost(doc, outer);
    const plain = doc.createElement("div");
    plain.attachShadow({ mode: "open" });
    doc.body.append(plain);

    injectShadowStylesheet(doc, { href: "/a.css" });
    injectShadowStylesheet(doc, { href: "/a.css" });

    expect(outer.querySelectorAll(STYLESHEET_SELECTOR)).toHaveLength(1);
    expect(inner.querySelectorAll(STYLESHEET_SELECTOR)).toHaveLength(1);
    expect(plain.shadowRoot?.querySelector(STYLESHEET_SELECTOR)).toBeNull();
  });
});

describe("withShadowStylesheet", () => {
  it("adds the document link before the caller's beforeSsr", () => {
    const doc = blankDocument();
    const seen: number[] = [];
    const options = withShadowStylesheet(
      { href: "/a.css" },
      {
        beforeSsr: (target: Document) => {
          seen.push(target.querySelectorAll(STYLESHEET_SELECTOR).length);
        },
      },
    );
    options.beforeSsr?.(doc);
    expect(seen).toEqual([1]);
  });

  it("rejects unsupported shadow root serialization modes", () => {
    expect(() =>
      withShadowStylesheet({ href: "/a.css" }, { serializeShadowRoot: "scoped" } as never),
    ).toThrow(/declarative shadow DOM/u);
  });
});
