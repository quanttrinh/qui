import { describe, expect, it, vi } from "vitest";

import { KeyedHostRegistry } from "./index";

interface Entry {
  id: string;
  host: string;
}

function entry(id: string, host = id): Entry {
  return { id, host };
}

describe("KeyedHostRegistry", () => {
  it("tracks entries by key in registration order", () => {
    const registry = new KeyedHostRegistry<Entry>();
    const first = entry("one");
    const second = entry("two");

    registry.register("one", first);
    registry.register("two", second);

    expect(registry.get("one")).toBe(first);
    expect(registry.get("two")).toBe(second);
    expect(registry.values()).toEqual([first, second]);
  });

  it("keeps an existing key's position when its entry is replaced", () => {
    const registry = new KeyedHostRegistry<Entry>();
    const first = entry("one");
    const second = entry("two");
    const replacement = entry("one", "replacement");

    registry.register("one", first);
    registry.register("two", second);
    registry.register("one", replacement);

    expect(registry.values()).toEqual([replacement, second]);
  });

  it("returns an idempotent unregister and ignores stale teardown", () => {
    const registry = new KeyedHostRegistry<Entry>();
    const first = entry("one");
    const replacement = entry("one", "replacement");
    const unregisterFirst = registry.register("one", first);
    const unregisterReplacement = registry.register("one", replacement);

    unregisterFirst();
    unregisterFirst();

    expect(registry.get("one")).toBe(replacement);

    unregisterReplacement();
    unregisterReplacement();
    expect(registry.get("one")).toBeUndefined();
  });

  it("notifies once for changes made together, and not for a stale teardown", async () => {
    const onChange = vi.fn((): void => undefined);
    const registry = new KeyedHostRegistry<Entry>(onChange);
    const value = entry("one");
    const unregister = registry.register("one", value);
    registry.register("two", entry("two"));
    expect(onChange).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledOnce();

    unregister();
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledTimes(2);
    unregister();
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
