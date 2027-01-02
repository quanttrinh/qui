import type { VNode } from "@stencil/core";

import { describe, expect, h, it, render } from "@stencil/vitest";
import { vi } from "vitest";
import { userEvent } from "vitest/browser";

import { queryControl, resolveHost } from "../../../tests/test-utils/component";
import { typeInto } from "../../../tests/test-utils/interactions";

/** A prop that is set wins, user actions emit, and form reset or restore only changes internal state. */

interface FormCallbacks {
  formStateRestoreCallback: (state: string) => void;
}

/** Restores through the component instance, as the browser does. */
async function restore(host: HTMLElement, values: string[]): Promise<void> {
  (host as unknown as FormCallbacks).formStateRestoreCallback(JSON.stringify(values));
  await Promise.resolve();
}

interface Choice {
  tag: string;
  uncontrolled: () => VNode;
  controlled: () => VNode;
  /** Makes the other choice. */
  change: (host: HTMLElement) => void | Promise<void>;
  read: (host: HTMLElement) => Promise<unknown>;
  initial: unknown;
  changed: unknown;
  event: string;
  /** The prop, and form state that restores the changed choice. */
  prop: string;
  state: string[];
}

const options = [
  { value: "a", label: "A", disabled: false },
  { value: "b", label: "B", disabled: false },
];

const clickSecondOption = async (host: HTMLElement): Promise<void> => {
  queryControl<HTMLButtonElement>(host, "button[part=trigger]").click();
  const option = await vi.waitFor(() =>
    queryControl<HTMLElement>(host, '[role=option][data-value="b"]'),
  );
  option.click();
};

const radios = (): VNode[] => [
  <qui-radio value="a">A</qui-radio>,
  <qui-radio value="b">B</qui-radio>,
];

const choices: Choice[] = [
  {
    tag: "qui-checkbox",
    uncontrolled: () => <qui-checkbox name="x" />,
    controlled: () => <qui-checkbox name="x" checked={false} />,
    change: (host) => {
      queryControl<HTMLInputElement>(host, "input").click();
    },
    read: (host) => (host as HTMLQuiCheckboxElement).getChecked(),
    initial: false,
    changed: true,
    event: "checkedchange",
    prop: "checked",
    state: ["on"],
  },
  {
    tag: "qui-switch",
    uncontrolled: () => <qui-switch name="x" />,
    controlled: () => <qui-switch name="x" checked={false} />,
    change: (host) => {
      queryControl<HTMLInputElement>(host, "input").click();
    },
    read: (host) => (host as HTMLQuiSwitchElement).getChecked(),
    initial: false,
    changed: true,
    event: "checkedchange",
    prop: "checked",
    state: ["on"],
  },
  {
    tag: "qui-radio-group",
    uncontrolled: () => (
      <qui-radio-group name="x" defaultValue="a">
        {radios()}
      </qui-radio-group>
    ),
    controlled: () => (
      <qui-radio-group name="x" value="a">
        {radios()}
      </qui-radio-group>
    ),
    change: (host) => {
      const second = host.querySelectorAll<HTMLElement>("qui-radio")[1];
      queryControl<HTMLInputElement>(second, "input").click();
    },
    read: (host) => (host as HTMLQuiRadioGroupElement).getValue(),
    initial: "a",
    changed: "b",
    event: "valuechange",
    prop: "value",
    state: ["b"],
  },
  {
    tag: "qui-slider",
    uncontrolled: () => <qui-slider name="x" defaultValue={10} />,
    controlled: () => <qui-slider name="x" value={10} />,
    change: async (host) => {
      const input = host.shadowRoot?.querySelector("input");
      input?.focus();
      await userEvent.keyboard("{ArrowRight}");
    },
    read: (host) => (host as HTMLQuiSliderElement).getValue(),
    initial: 10,
    changed: 11,
    event: "valuechange",
    prop: "value",
    state: ["11"],
  },
  {
    tag: "qui-toggle-group",
    uncontrolled: () => (
      <qui-toggle-group name="x" defaultValue="a">
        <qui-toggle value="a">A</qui-toggle>
        <qui-toggle value="b">B</qui-toggle>
      </qui-toggle-group>
    ),
    controlled: () => (
      <qui-toggle-group name="x" value={["a"]}>
        <qui-toggle value="a">A</qui-toggle>
        <qui-toggle value="b">B</qui-toggle>
      </qui-toggle-group>
    ),
    change: (host) => {
      host.querySelectorAll("qui-toggle")[1]?.shadowRoot?.querySelector("button")?.click();
    },
    read: (host) => (host as HTMLQuiToggleGroupElement).getValue(),
    initial: ["a"],
    changed: ["b"],
    event: "valuechange",
    prop: "value",
    state: ["b"],
  },
  {
    tag: "qui-select",
    uncontrolled: () => <qui-select name="x" items={options} defaultValue={["a"]} />,
    controlled: () => <qui-select name="x" items={options} value={["a"]} />,
    change: clickSecondOption,
    read: (host) => (host as HTMLQuiSelectElement).getValue(),
    initial: ["a"],
    changed: ["b"],
    event: "valuechange",
    prop: "value",
    state: ["b"],
  },
  {
    tag: "qui-combobox",
    uncontrolled: () => <qui-combobox name="x" items={options} defaultValue={["a"]} />,
    controlled: () => <qui-combobox name="x" items={options} value={["a"]} />,
    change: clickSecondOption,
    read: (host) => (host as HTMLQuiComboboxElement).getValue(),
    initial: ["a"],
    changed: ["b"],
    event: "valuechange",
    prop: "value",
    state: ["b"],
  },
];

describe.each(choices)("$tag controlled state", (choice) => {
  const setup = async (vnode: VNode) => {
    const { root, spyOnEvent } = await render(<form>{vnode}</form>);
    const form = resolveHost<HTMLFormElement>(root, "form");
    const host = resolveHost(root, choice.tag);
    return { form, host, spy: spyOnEvent(choice.event) };
  };

  it("keeps responding after a form reset", async () => {
    const { form, host } = await setup(choice.uncontrolled());

    await choice.change(host);
    await expect.poll(() => choice.read(host)).toEqual(choice.changed);
    form.reset();
    await expect.poll(() => choice.read(host)).toEqual(choice.initial);
    expect((host as unknown as Record<string, unknown>)[choice.prop]).toBeUndefined();

    await choice.change(host);
    await expect.poll(() => choice.read(host)).toEqual(choice.changed);
  });

  it("keeps responding after its state is restored", async () => {
    const { host } = await setup(choice.uncontrolled());

    await restore(host, choice.state);
    await expect.poll(() => choice.read(host)).toEqual(choice.changed);
    expect((host as unknown as Record<string, unknown>)[choice.prop]).toBeUndefined();
  });

  it("only emits while the prop is set", async () => {
    const { form, host, spy } = await setup(choice.controlled());

    await choice.change(host);
    await expect.poll(() => spy.events.length).toBe(1);
    expect(await choice.read(host)).toEqual(choice.initial);

    await restore(host, choice.state);
    form.reset();
    expect(await choice.read(host)).toEqual(choice.initial);
    expect((host as unknown as Record<string, unknown>)[choice.prop]).toEqual(choice.initial);
  });
});

describe.each(["qui-input", "qui-textarea"] as const)("%s text state", (tag) => {
  const control = tag === "qui-input" ? "input" : "textarea";
  const setup = async (props: Record<string, unknown>) => {
    const { root } = await render(<form>{h(tag, { name: "x", ...props })}</form>);
    const form = resolveHost<HTMLFormElement>(root, "form");
    const host = resolveHost<HTMLQuiInputElement>(root, tag);
    return { form, host, native: queryControl<HTMLInputElement>(host, control) };
  };

  it("resets to its default without writing the prop", async () => {
    const { form, host, native } = await setup({ defaultValue: "abc" });

    typeInto(native, "abcd");
    form.reset();
    expect(native.value).toBe("abc");
    expect(host.value).toBeUndefined();

    typeInto(native, "x");
    expect(await host.getValue()).toBe("x");
  });

  it("stays editable while value is set, and resets to it", async () => {
    const { form, host, native } = await setup({ value: "abc" });

    typeInto(native, "abcd");
    expect(await host.getValue()).toBe("abcd");
    expect(host.value).toBe("abc");

    form.reset();
    expect(native.value).toBe("abc");
  });
});

describe.each(["qui-select", "qui-combobox"] as const)("%s open prop", (tag) => {
  const setup = async (props: Record<string, unknown>) => {
    const result = await render(h(tag, { items: options, ...props }));
    const host = resolveHost<HTMLQuiSelectElement>(result.root, tag);
    const trigger = queryControl<HTMLButtonElement>(host, "button[part=trigger]");
    const combobox = queryControl<HTMLElement>(host, "[role=combobox]");
    return { ...result, combobox, host, trigger, spy: result.spyOnEvent("openchange") };
  };

  it("stays open and only emits while open is true", async () => {
    const { combobox, spy, trigger, waitForChanges } = await setup({ open: true });

    trigger.click();
    await waitForChanges();
    expect(combobox.getAttribute("aria-expanded")).toBe("true");
    expect(spy.lastEvent?.detail).toEqual({ open: false, reason: "trigger" });
  });

  it("stays closed and only emits while open is false", async () => {
    const { combobox, spy, trigger, waitForChanges } = await setup({ open: false });

    trigger.click();
    await waitForChanges();
    expect(combobox.getAttribute("aria-expanded")).toBe("false");
    trigger.click();
    await waitForChanges();
    expect(spy.events.map((event) => event.detail as unknown)).toEqual([
      { open: true, reason: "trigger" },
      { open: true, reason: "trigger" },
    ]);
  });

  it("follows an owner that answers openchange, emitting once per change", async () => {
    const { combobox, host, spy, trigger, waitForChanges } = await setup({ open: false });
    host.addEventListener("openchange", (event) => {
      const { open } = (event as CustomEvent<{ open: boolean }>).detail;
      setTimeout(() => {
        host.open = open;
      });
    });

    trigger.click();
    await expect.poll(() => combobox.getAttribute("aria-expanded")).toBe("true");
    trigger.click();
    await expect.poll(() => combobox.getAttribute("aria-expanded")).toBe("false");
    await waitForChanges();
    expect(spy.events).toHaveLength(2);
  });

  it("activates the selected option when the prop opens the list", async () => {
    const { combobox, setProps, spy, waitForChanges } = await setup({ defaultValue: ["b"] });

    await setProps({ open: true });
    await waitForChanges();
    expect(combobox.getAttribute("aria-expanded")).toBe("true");
    expect(spy.lastEvent?.detail).toEqual({ open: true, reason: "prop" });
    expect(combobox.getAttribute("aria-activedescendant")).toMatch(/1$/u);

    await setProps({ open: false });
    await waitForChanges();
    expect(combobox.getAttribute("aria-expanded")).toBe("false");
  });
});

const setupDialog = async (props: { open?: boolean }) => {
  const result = await render(
    <qui-dialog {...props}>
      <qui-dialog-trigger slot="trigger">Open</qui-dialog-trigger>
      <qui-dialog-title>Title</qui-dialog-title>
      <qui-dialog-close>Close</qui-dialog-close>
    </qui-dialog>,
  );
  await result.waitForChanges();
  const { root } = result;
  return {
    ...result,
    host: resolveHost<HTMLQuiDialogElement>(root, "qui-dialog"),
    dialog: queryControl<HTMLDialogElement>(resolveHost(root, "qui-dialog"), "dialog"),
    press: (tag: string): void => {
      queryControl<HTMLElement>(resolveHost(root, tag), "button").click();
    },
    spy: result.spyOnEvent("openchange"),
  };
};

describe("qui-dialog open prop", () => {
  it("stays open and only emits while open is true", async () => {
    const { dialog, press, spy } = await setupDialog({ open: true });

    press("qui-dialog-close");
    expect(dialog.open).toBe(true);
    expect(spy.lastEvent?.detail).toEqual({ open: false, returnValue: "" });

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => spy.events.length).toBe(2);
    // A second Escape without another interaction cannot be cancelled.
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => spy.events.length).toBe(3);
    await expect.poll(() => dialog.open).toBe(true);
    expect(dialog.matches(":modal")).toBe(true);
  });

  it("shows again after the native dialog closed itself", async () => {
    const { dialog, spy } = await setupDialog({ open: true });

    dialog.close("ok");
    await expect.poll(() => spy.events.length).toBe(1);
    expect(spy.lastEvent?.detail).toEqual({ open: false, returnValue: "ok" });
    await expect.poll(() => dialog.open).toBe(true);
    expect(spy.events).toHaveLength(1);
  });

  it("stays closed and only emits while open is false", async () => {
    const { dialog, press, spy } = await setupDialog({ open: false });

    press("qui-dialog-trigger");
    expect(dialog.open).toBe(false);
    expect(spy.lastEvent?.detail).toEqual({ open: true, returnValue: "" });
  });

  it("follows an owner that answers openchange, emitting once per change", async () => {
    const { dialog, host, press, spy, waitForChanges } = await setupDialog({ open: false });
    host.addEventListener("openchange", (event) => {
      host.open = event.detail.open;
    });

    press("qui-dialog-trigger");
    await expect.poll(() => dialog.open).toBe(true);
    dialog.close("ok");
    await expect.poll(() => host.open).toBe(false);
    await waitForChanges();
    expect(dialog.open).toBe(false);
    expect(await host.isDialogOpen()).toBe(false);
    expect(spy.events.map((event) => event.detail as unknown)).toEqual([
      { open: true, returnValue: "" },
      { open: false, returnValue: "ok" },
    ]);
  });
});
