import { describe, expect, it } from "vitest";

import { createTestControllerHost } from "../../../tests/test-utils/controller-host";
import { fakeTrigger, keyEvent } from "../../../tests/test-utils/fake-trigger";
import { RadioGroupController } from "./controller";

const VALUES = ["one", "two", "three"];

function createController(options?: { value?: string; defaultValue?: string }) {
  const changes: (string | undefined)[] = [];
  const form = { isDisabled: false, isReadOnly: false, isInvalid: false };
  const host = Object.assign(createTestControllerHost(), options);
  const controller = new RadioGroupController(
    host,
    () => form,
    (next) => {
      changes.push(next);
    },
  );
  controller.hostWillLoad();
  const inputs = VALUES.map((value, index) => {
    const input = fakeTrigger(index);
    const element = input as unknown as HTMLInputElement;
    controller.inputs.add(value, element, element);
    return input;
  });
  return { controller, changes, form, inputs };
}

describe("RadioGroupController", () => {
  it("selects an uncontrolled value and emits it", () => {
    const { controller, changes } = createController({ defaultValue: "one" });
    controller.select("two");
    controller.select("two");
    expect(controller.value).toBe("two");
    expect(changes).toEqual(["two"]);
  });

  it("keeps a controlled value while emitting the next value", () => {
    const { controller, changes } = createController({ value: "one" });
    controller.select("two");
    expect(controller.value).toBe("one");
    expect(changes).toEqual(["two"]);
  });

  it("ignores disabled and read-only groups", () => {
    const { controller, changes, form } = createController({ defaultValue: "one" });
    form.isDisabled = true;
    controller.select("two");
    form.isDisabled = false;
    form.isReadOnly = true;
    controller.select("two");
    expect(controller.value).toBe("one");
    expect(changes).toEqual([]);
  });

  it("uses the selected radio as the tab stop, else the first enabled one", () => {
    const { controller, inputs } = createController();
    expect(controller.tabStop()).toBe(inputs[0]);
    inputs[0].disabled = true;
    expect(controller.tabStop()).toBe(inputs[1]);
    controller.select("three");
    expect(controller.tabStop()).toBe(inputs[2]);
  });

  it("moves focus and selection with either arrow axis, wrapping at the ends", () => {
    const { controller, inputs } = createController({ defaultValue: "one" });
    controller.handleKeyDown(keyEvent("ArrowRight"), "one");
    expect(inputs[1].focus).toHaveBeenCalledOnce();
    expect(controller.value).toBe("two");
    controller.handleKeyDown(keyEvent("ArrowDown"), "two");
    controller.handleKeyDown(keyEvent("ArrowDown"), "three");
    expect(controller.value).toBe("one");
  });

  it("resets and restores values", () => {
    const { controller } = createController({ defaultValue: "one" });
    controller.select("two");
    controller.reset();
    expect(controller.value).toBe("one");
    controller.restore("three");
    expect(controller.value).toBe("three");
    expect(controller.initialValue).toBe("one");
  });
});
