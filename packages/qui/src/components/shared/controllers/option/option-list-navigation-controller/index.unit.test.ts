import { describe, expect, it } from "vitest";

import type { OptionItem } from "../../../helpers/option/option";

import { createTestControllerHost } from "../../../../../../tests/test-utils/controller-host";
import { OptionListNavigationController } from "./index";

const items: OptionItem[] = [
  { value: "one", label: "One", disabled: false },
  { value: "two", label: "Two", disabled: false },
  { value: "disabled", label: "Disabled", disabled: true },
  { value: "three", label: "Three", disabled: false },
];

function createController(options?: { looping?: boolean; selected?: string[] }) {
  const opened: { open: boolean; reason: string }[] = [];
  const revealed: number[] = [];
  let readOnly = false;
  const controller = new OptionListNavigationController<OptionItem>(createTestControllerHost(), {
    getItems: () => items,
    getSelected: () => options?.selected ?? [],
    isDisabled: () => false,
    isReadOnly: () => readOnly,
    isLooping: () => options?.looping ?? true,
    onOpenChange: (open, reason) => {
      opened.push({ open, reason });
    },
    onReveal: (index) => {
      revealed.push(index);
    },
  });
  return {
    controller,
    opened,
    revealed,
    setReadOnly: (value: boolean) => {
      readOnly = value;
    },
  };
}

describe("OptionListNavigationController", () => {
  it("opens with the initial active item and closes", () => {
    const { controller, opened } = createController({ selected: ["two"] });
    controller.openMenu("test");
    expect(controller.open).toBe(true);
    expect(controller.activeValue).toBe("two");
    expect(opened).toEqual([{ open: true, reason: "test" }]);

    controller.closeMenu("test");
    expect(controller.open).toBe(false);
    expect(controller.activeValue).toBeUndefined();
    expect(opened.at(-1)).toEqual({ open: false, reason: "test" });
  });

  it("falls back to the first enabled item when no enabled item is selected", () => {
    const { controller } = createController({ selected: ["disabled", "missing"] });
    controller.openMenu("test");
    expect(controller.activeValue).toBe("one");
  });

  it("reports the active index only while open", () => {
    const { controller } = createController({ selected: ["three"] });
    expect(controller.activeIndex).toBe(-1);
    controller.openMenu("test");
    expect(controller.activeIndex).toBe(3);
    controller.closeMenu("test");
    expect(controller.activeIndex).toBe(-1);
  });

  it("does not open while read-only", () => {
    const { controller, setReadOnly } = createController();
    setReadOnly(true);
    controller.openMenu("test");
    expect(controller.open).toBe(false);
  });

  it("moves through enabled items and loops", () => {
    const { controller } = createController({ selected: ["one"] });
    controller.openMenu("test");
    controller.move(1);
    expect(controller.activeValue).toBe("two");
    controller.move(1);
    expect(controller.activeValue).toBe("three");
    controller.move(1);
    expect(controller.activeValue).toBe("one");
    controller.move(-1);
    expect(controller.activeValue).toBe("three");
  });

  it("stops at the ends without looping", () => {
    const { controller } = createController({ selected: ["one"], looping: false });
    controller.openMenu("test");
    controller.move(-1);
    expect(controller.activeValue).toBe("one");
    controller.edge("last");
    controller.move(1);
    expect(controller.activeValue).toBe("three");
  });

  it("selects the first and last enabled items", () => {
    const { controller } = createController();
    controller.edge("first");
    expect(controller.activeValue).toBe("one");
    controller.edge("last");
    expect(controller.activeValue).toBe("three");
  });

  it("finds the first enabled item with a prefix", () => {
    const { controller } = createController();
    expect(controller.findByPrefix("th")?.value).toBe("three");
    expect(controller.findByPrefix("dis")).toBeUndefined();
  });

  it("reveals a newly active item after render", () => {
    const { controller, revealed } = createController({ selected: ["one"] });
    controller.openMenu("test");
    controller.setActive("three");
    controller.hostDidRender();
    expect(revealed).toEqual([3]);

    controller.hostDidRender();
    expect(revealed).toEqual([3]);
  });
});
