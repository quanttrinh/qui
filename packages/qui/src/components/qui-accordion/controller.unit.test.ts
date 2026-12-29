import { describe, expect, it } from "vitest";

import { createTestControllerHost } from "../../../tests/test-utils/controller-host";
import { fakeTrigger } from "../../../tests/test-utils/fake-trigger";
import { AccordionController } from "./controller";

function createEnvironment(options?: {
  multiple?: boolean;
  collapsible?: boolean;
  defaultValue?: string[];
}) {
  const changes: string[][] = [];
  const triggers = ["one", "two", "three"].map((value, index) =>
    fakeTrigger(index, { id: `accordion:test:trigger-${value}` }),
  );
  const controller = new AccordionController(createTestControllerHost(), {
    getValue: () => undefined,
    getDefaultValue: () => options?.defaultValue,
    getMultiple: () => options?.multiple ?? false,
    getCollapsible: () => options?.collapsible ?? false,
    onChange: (value) => {
      changes.push(value);
    },
  });
  controller.hostWillLoad();
  for (const [index, value] of ["one", "two", "three"].entries()) {
    const trigger = triggers[index];
    const button = trigger as unknown as HTMLButtonElement;
    controller.triggers.add(value, button, button);
  }
  return {
    controller,
    changes,
    triggers,
  };
}

describe("AccordionController", () => {
  it("expands one item at a time", () => {
    const { controller, changes } = createEnvironment();
    controller.toggle("one");
    expect(controller.value).toEqual(["one"]);
    expect(changes).toEqual([["one"]]);

    controller.toggle("two");
    expect(controller.value).toEqual(["two"]);
    controller.toggle("two");
    expect(controller.value).toEqual(["two"]);
  });

  it("collapses when collapsible", () => {
    const { controller, changes } = createEnvironment({
      collapsible: true,
      defaultValue: ["one"],
    });
    controller.toggle("one");
    expect(controller.value).toEqual([]);
    expect(changes).toEqual([[]]);
  });

  it("adds and removes items when multiple", () => {
    const { controller } = createEnvironment({ multiple: true, defaultValue: ["one"] });
    controller.toggle("two");
    expect(controller.value).toEqual(["one", "two"]);
    controller.toggle("one");
    expect(controller.value).toEqual(["two"]);
  });

  it("tracks focus and keyboards movement without wrapping", () => {
    const { controller, triggers } = createEnvironment();
    controller.focus("one");
    expect(controller.focusedValue).toBe("one");
    controller.move("one", 1);
    expect(triggers[1].focus).toHaveBeenCalledOnce();
    controller.move("two", -1);
    expect(triggers[0].focus).toHaveBeenCalledOnce();
    controller.edge("last");
    expect(triggers[2].focus).toHaveBeenCalledOnce();
    controller.blur();
    expect(controller.focusedValue).toBeUndefined();
  });

  it("skips disabled triggers during navigation", () => {
    const { controller, triggers } = createEnvironment();
    const [, disabled] = triggers;
    disabled.disabled = true;
    controller.focus("one");
    controller.move("one", 1);
    expect(triggers[2].focus).toHaveBeenCalledOnce();
    expect(disabled.focus).not.toHaveBeenCalled();
  });

  it("preserves registration order when a trigger is replaced", () => {
    const { controller, triggers } = createEnvironment();
    const replacement = fakeTrigger(0);
    const button = replacement as unknown as HTMLButtonElement;
    controller.triggers.add("one", button, button);

    controller.edge("first");
    expect(replacement.focus).toHaveBeenCalledOnce();
    expect(triggers[0].focus).not.toHaveBeenCalled();

    controller.edge("last");
    expect(triggers[2].focus).toHaveBeenCalledOnce();
  });

  it("ignores stale teardown after a trigger is replaced", () => {
    const { controller, triggers } = createEnvironment();
    const first = triggers[0] as unknown as HTMLButtonElement;
    const unregisterFirst = controller.triggers.add("one", first, first);
    const replacement = fakeTrigger(0);
    const replacementButton = replacement as unknown as HTMLButtonElement;
    controller.triggers.add("one", replacementButton, replacementButton);

    unregisterFirst();
    unregisterFirst();

    expect(controller.triggers.get("one")?.trigger).toBe(replacementButton);
  });

  it("tracks content hosts by value", () => {
    const { controller } = createEnvironment();
    const first = { id: "first" } as HTMLElement;
    const second = { id: "second" } as HTMLElement;
    const unregisterFirst = controller.contents.register("one", first);
    controller.contents.register("two", second);

    unregisterFirst();
    expect(controller.contents.get("one")).toBeUndefined();
    expect(controller.contents.get("two")).toBe(second);
  });
});
