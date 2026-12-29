import { describe, expect, it } from "vitest";

import { createTestControllerHost } from "../../../tests/test-utils/controller-host";
import { fakeTrigger, keyEvent } from "../../../tests/test-utils/fake-trigger";
import { AccordionController } from "./controller";

const VALUES = ["one", "two", "three"];

function createEnvironment(options?: {
  multiple?: boolean;
  collapsible?: boolean;
  defaultValue?: string[];
}) {
  const changes: string[][] = [];
  const triggers = VALUES.map((_, index) => fakeTrigger(index));
  const host = Object.assign(createTestControllerHost(), {
    multiple: false,
    collapsible: false,
    disabled: false,
    orientation: "vertical" as const,
    headingLevel: 3,
    ...options,
  });
  const controller = new AccordionController(host, (value) => {
    changes.push(value);
  });
  controller.hostWillLoad();
  for (const [index, value] of VALUES.entries()) {
    const button = triggers[index] as unknown as HTMLButtonElement;
    controller.triggers.add(value, button, button);
  }
  return { controller, changes, triggers };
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

  it("moves focus along its axis without wrapping", () => {
    const { controller, triggers } = createEnvironment();
    controller.handleKeyDown(keyEvent("ArrowDown"), "one");
    expect(triggers[1].focus).toHaveBeenCalledOnce();
    controller.handleKeyDown(keyEvent("ArrowUp"), "one");
    controller.handleKeyDown(keyEvent("ArrowRight"), "two");
    expect(triggers[2].focus).not.toHaveBeenCalled();
    controller.handleKeyDown(keyEvent("End"), "one");
    expect(triggers[2].focus).toHaveBeenCalledOnce();
  });
});
