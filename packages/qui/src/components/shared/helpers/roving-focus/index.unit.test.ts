import { describe, expect, it, vi } from "vitest";

import { fakeTrigger, keyEvent } from "../../../../../tests/test-utils/fake-trigger";
import { arrowDelta, moveIndex, RovingFocusRegistry } from "./index";

function add(registry: RovingFocusRegistry, value: string, order: number) {
  const trigger = fakeTrigger(order);
  const element = trigger as unknown as HTMLButtonElement;
  return { trigger, remove: registry.add(value, element, element) };
}

const values = (registry: RovingFocusRegistry): string[] =>
  registry.enabled().map(({ value }) => value);

describe("moveIndex", () => {
  it("moves within the list and stops at edges when not looping", () => {
    expect(moveIndex(3, 0, { delta: 1 })).toBe(1);
    expect(moveIndex(3, 2, { delta: -1 })).toBe(1);
    expect(moveIndex(3, 2, { delta: 1 })).toBeUndefined();
    expect(moveIndex(3, 0, { delta: -1 })).toBeUndefined();
  });

  it("wraps when looping", () => {
    expect(moveIndex(3, 2, { delta: 1, loop: true })).toBe(0);
    expect(moveIndex(3, 0, { delta: -1, loop: true })).toBe(2);
  });

  it("selects an edge when the current index is missing", () => {
    expect(moveIndex(3, -1, { delta: 1 })).toBe(0);
    expect(moveIndex(3, -1, { delta: -1 })).toBe(2);
  });

  it("returns undefined for an empty list", () => {
    expect(moveIndex(0, -1, { delta: 1, loop: true })).toBeUndefined();
  });
});

describe("arrowDelta", () => {
  it("limits arrows to the given axis", () => {
    expect(arrowDelta("ArrowDown", "vertical")).toBe(1);
    expect(arrowDelta("ArrowUp", "vertical")).toBe(-1);
    expect(arrowDelta("ArrowDown", "horizontal")).toBeUndefined();
    expect(arrowDelta("ArrowRight", "vertical")).toBeUndefined();
    expect(arrowDelta("ArrowDown")).toBe(1);
    expect(arrowDelta("ArrowLeft")).toBe(-1);
    expect(arrowDelta("Enter")).toBeUndefined();
  });

  it("mirrors only the horizontal arrows in RTL", () => {
    expect(arrowDelta("ArrowLeft", "horizontal", true)).toBe(1);
    expect(arrowDelta("ArrowRight", "horizontal", true)).toBe(-1);
    expect(arrowDelta("ArrowDown", "vertical", true)).toBe(1);
  });
});

describe("RovingFocusRegistry", () => {
  it("lists enabled entries in document order", () => {
    const registry = new RovingFocusRegistry();
    add(registry, "three", 3);
    add(registry, "one", 1);
    const { trigger } = add(registry, "two", 2);
    expect(values(registry)).toEqual(["one", "two", "three"]);

    trigger.disabled = true;
    expect(values(registry)).toEqual(["one", "three"]);
  });

  it("sorts only after a change, so large groups stay fast", () => {
    const registry = new RovingFocusRegistry();
    add(registry, "two", 2);
    const { trigger } = add(registry, "one", 1);
    const compare = vi.spyOn(trigger, "compareDocumentPosition");
    expect(registry.tabStop(undefined)?.value).toBe("one");
    const calls = compare.mock.calls.length;
    expect(registry.tabStop("missing")?.value).toBe("one");
    expect(compare).toHaveBeenCalledTimes(calls);

    const { remove } = add(registry, "zero", 0);
    expect(registry.tabStop(undefined)?.value).toBe("zero");
    remove();
    expect(registry.tabStop(undefined)?.value).toBe("one");
  });

  it("uses the selected entry as the tab stop unless it is disabled", () => {
    const registry = new RovingFocusRegistry();
    add(registry, "one", 1);
    const { trigger } = add(registry, "two", 2);
    expect(registry.tabStop("two")?.value).toBe("two");
    trigger.disabled = true;
    expect(registry.tabStop("two")?.value).toBe("one");
  });

  it("reports changes and ignores a stale teardown", async () => {
    const onChange = vi.fn();
    const registry = new RovingFocusRegistry(onChange);
    const first = add(registry, "one", 1);
    const second = add(registry, "one", 1);
    first.remove();
    expect(registry.get("one")?.control).toBe(second.trigger);
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("resolves arrow, Home, and End keys past disabled entries", () => {
    const registry = new RovingFocusRegistry();
    add(registry, "one", 1);
    add(registry, "two", 2).trigger.disabled = true;
    add(registry, "three", 3);

    expect(registry.fromKey(keyEvent("ArrowDown"), "one")?.value).toBe("three");
    expect(registry.fromKey(keyEvent("End"), "one")?.value).toBe("three");
    expect(registry.fromKey(keyEvent("Home"), "three")?.value).toBe("one");
  });

  it("claims navigation keys even when the move is blocked", () => {
    const registry = new RovingFocusRegistry();
    add(registry, "one", 1);
    const event = keyEvent("ArrowDown");
    expect(registry.fromKey(event, "one")).toBeUndefined();
    expect(event.defaultPrevented).toBe(true);
  });

  it("leaves other keys and modified arrows to the browser", () => {
    const registry = new RovingFocusRegistry();
    add(registry, "one", 1);
    add(registry, "two", 2);
    for (const event of [keyEvent("a"), keyEvent("ArrowRight", { altKey: true })]) {
      expect(registry.fromKey(event, "one")).toBeUndefined();
      expect(event.defaultPrevented).toBe(false);
    }
  });
});
