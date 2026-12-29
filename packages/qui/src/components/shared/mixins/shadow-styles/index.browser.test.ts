import { describe, expect, it } from "vitest";

import { ShadowStylesMixin } from "./index";

interface MixedInstance {
  host: HTMLElement;
  connectedCallback: () => void;
}

describe("ShadowStylesMixin", () => {
  it("links the shared stylesheet and forwards the previous lifecycle", () => {
    const calls: string[] = [];
    class Base {
      host = document.createElement("div");

      constructor() {
        this.host.attachShadow({ mode: "open" });
      }

      // oxlint-disable-next-line eslint/class-methods-use-this -- lifecycle hook recorded without instance state.
      connectedCallback(): void {
        calls.push("base");
      }
    }
    // oxlint-disable-next-line eslint/new-cap -- the mixin factory is applied directly in this test.
    const Mixed = ShadowStylesMixin(Base) as unknown as new () => MixedInstance;
    const instance = new Mixed();

    instance.connectedCallback();

    expect(calls).toEqual(["base"]);
    expect(instance.host.dataset.quiShadowStyles).toBe("");
    expect(instance.host.shadowRoot?.querySelector("link[data-qui-styles]")).not.toBeNull();
  });
});
