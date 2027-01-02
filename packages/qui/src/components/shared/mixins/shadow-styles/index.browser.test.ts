import { describe, expect, it } from "vitest";

import { ShadowStylesMixin } from "./index";

describe("ShadowStylesMixin", () => {
  it("links the shared stylesheet and forwards the previous lifecycle", () => {
    const calls: string[] = [];
    class Base extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: "open" });
      }

      connectedCallback(): void {
        calls.push("base");
      }
    }
    const Mixed = ShadowStylesMixin(Base) as unknown as typeof Base;
    customElements.define("qui-shadow-styles-test", Mixed);
    const element = new Mixed();

    document.body.append(element);

    expect(calls).toEqual(["base"]);
    const root = element.shadowRoot;
    expect(
      (root?.adoptedStyleSheets.length ?? 0) > 0 ||
        root?.querySelector("link[data-qui-styles]") !== null,
    ).toBe(true);
    element.remove();
  });
});
