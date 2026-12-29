import type { MixedInCtor } from "@stencil/core";

import { Mixin } from "@stencil/core";
import { describe, expect, it } from "vitest";

import { TestController } from "../../../../../tests/test-utils/test-controller";
import { ControllerHostMixin } from "./index";

interface HookBase {
  connectedCallback?(): void;
  componentDidRender?(): void;
}

class TestComponent extends Mixin(ControllerHostMixin) {
  protected readonly host = {} as HTMLElement;
}

describe("ControllerHostMixin", () => {
  it("forwards lifecycle hooks to registered controllers", () => {
    const component = new TestComponent();
    const controller = new TestController(component);

    component.componentWillLoad();
    component.connectedCallback();
    component.disconnectedCallback();

    expect(controller.events).toEqual(["willLoad", "connected", "disconnected"]);
  });

  it.each(["outside", "inside"])("keeps the hooks of a mixin placed %s it", (position) => {
    const calls: string[] = [];
    const LoggingMixin = (Base: MixedInCtor<HookBase>) =>
      class extends Base {
        connectedCallback(): void {
          super.connectedCallback?.();
          calls.push("connectedCallback");
        }

        componentDidRender(): void {
          super.componentDidRender?.();
          calls.push("componentDidRender");
        }
      };
    class Outside extends Mixin(LoggingMixin, ControllerHostMixin) {}
    class Inside extends Mixin(ControllerHostMixin, LoggingMixin) {}
    const component = position === "outside" ? new Outside() : new Inside();
    const controller = new TestController(component);

    component.connectedCallback();
    component.componentDidRender();

    expect(calls).toEqual(["connectedCallback", "componentDidRender"]);
    expect(controller.events).toEqual(["connected", "didRender"]);
  });

  it("disconnects a controller removed while connected", () => {
    const component = new TestComponent();
    const controller = new TestController(component);

    component.connectedCallback();
    component.removeController(controller);

    expect(controller.events).toEqual(["connected", "disconnected"]);
  });

  it("does not register the same controller twice", () => {
    const component = new TestComponent();
    const controller = new TestController(component);

    component.addController(controller);
    component.connectedCallback();

    expect(controller.events).toEqual(["connected"]);
  });
});
