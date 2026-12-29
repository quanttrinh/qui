import { describe, expect, it } from "vitest";

import { STYLESHEET_SELECTOR } from "../internal";
import { withShadowStylesheet } from "./index";

function blankDocument(): Document {
  return document.implementation.createHTMLDocument("ssr");
}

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

  it("marks a matching link and uses the document CSP nonce for a new one", () => {
    const doc = blankDocument();
    doc.head.innerHTML =
      '<meta name="csp-nonce" content="meta-nonce"><link rel="stylesheet" href="/a.css">';

    withShadowStylesheet({ href: "/a.css" }).beforeSsr?.(doc);
    expect(doc.querySelectorAll("link")).toHaveLength(1);
    expect(doc.querySelector(STYLESHEET_SELECTOR)?.getAttribute("href")).toBe("/a.css");

    withShadowStylesheet({ href: "/b.css" }).beforeSsr?.(doc);
    const links = [...doc.querySelectorAll(STYLESHEET_SELECTOR)];
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/b.css"]);
    expect(links[0]?.getAttribute("nonce")).toBe("meta-nonce");
  });

  it("rejects unsupported shadow root serialization modes", () => {
    expect(() =>
      withShadowStylesheet({ href: "/a.css" }, { serializeShadowRoot: "scoped" } as never),
    ).toThrow(/declarative shadow DOM/u);
  });
});
