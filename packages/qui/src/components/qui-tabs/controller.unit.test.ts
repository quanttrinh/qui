import { describe, expect, it } from "vitest";

import type { TabsHost } from "./controller";

import { createTestControllerHost } from "../../../tests/test-utils/controller-host";
import { fakeTrigger, keyEvent } from "../../../tests/test-utils/fake-trigger";
import { TabsController } from "./controller";

type Props = { -readonly [Key in "value" | "deselectable" | "activationMode"]?: TabsHost[Key] };

function createEnvironment(values: string[], initial: Props = {}) {
  const changes: (string | undefined)[] = [];
  const activationMode: TabsHost["activationMode"] = "automatic";
  const host = Object.assign(createTestControllerHost(), {
    value: undefined,
    orientation: "horizontal" as const,
    variant: "primary" as const,
    activationMode,
    deselectable: false,
    ...initial,
  });
  const triggers = values.map((_, index) => fakeTrigger(index));
  const controller = new TabsController(host, (value) => {
    changes.push(value);
  });
  controller.hostWillLoad();
  for (const [index, value] of values.entries()) {
    const button = triggers[index] as unknown as HTMLButtonElement;
    controller.triggers.add(value, button, button);
  }
  return { controller, changes, host, triggers };
}

describe("TabsController", () => {
  it("selects and emits values", () => {
    const { controller, changes } = createEnvironment(["one", "two"]);
    controller.select("one");
    controller.select("two");
    expect(controller.value).toBe("two");
    expect(controller.isSelected("two")).toBe(true);
    expect(changes).toEqual(["one", "two"]);
  });

  it("keeps a controlled value while emitting the next value", () => {
    const { controller, changes } = createEnvironment(["one", "two"], { value: "one" });
    controller.select("two");
    expect(controller.value).toBe("one");
    expect(changes).toEqual(["two"]);
  });

  it("clears the value only when deselectable", () => {
    const { controller, changes, host } = createEnvironment(["one", "two"]);
    controller.select("one");
    controller.select("one");
    expect(changes).toEqual(["one"]);
    host.deselectable = true;
    controller.select("one");
    expect(controller.value).toBeUndefined();
    expect(changes).toEqual(["one", undefined]);
  });

  it("moves and selects in automatic mode, wrapping by default", () => {
    const { controller, triggers } = createEnvironment(["one", "two", "three"]);
    controller.handleKeyDown(keyEvent("ArrowRight"), "one");
    expect(triggers[1].focus).toHaveBeenCalledOnce();
    expect(controller.value).toBe("two");

    controller.handleKeyDown(keyEvent("End"), "two");
    expect(controller.value).toBe("three");

    controller.handleKeyDown(keyEvent("ArrowRight"), "three");
    expect(controller.value).toBe("one");
  });

  it("does not deselect when a key lands on the selected tab", () => {
    const { controller, changes } = createEnvironment(["one", "two"], { deselectable: true });
    controller.select("one");
    controller.handleKeyDown(keyEvent("Home"), "one");
    expect(changes).toEqual(["one"]);
  });

  it("moves focus only in manual mode", () => {
    const { controller, changes, triggers } = createEnvironment(["one", "two"], {
      activationMode: "manual",
    });
    controller.handleKeyDown(keyEvent("ArrowRight"), "one");
    expect(triggers[1].focus).toHaveBeenCalledOnce();
    expect(changes).toEqual([]);
  });
});
