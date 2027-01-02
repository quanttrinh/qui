import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import {
  queryControl,
  queryPartIn,
  resolveForm,
  resolveHost,
} from "../../../tests/test-utils/component";
import { expectFocusedDeep } from "../../../tests/test-utils/interactions";
import { queryParts } from "../../../tests/test-utils/shadow";

function slider(root: HTMLElement): HTMLQuiSliderElement {
  return resolveHost<HTMLQuiSliderElement>(root, "qui-slider");
}

describe("qui-slider", () => {
  it("sets a single value from a pointer and emits valuechange", async () => {
    const {
      root,
      spyOnEvent,
      waitForChanges: wait,
    } = await render(<qui-slider defaultValue={20} min={0} max={100} />);
    const spy = spyOnEvent("valuechange");
    const host = slider(root);
    host.style.width = "200px";
    await wait();

    await userEvent.click(queryPartIn(host, "root"));
    await expect.poll(async () => host.getValue()).toBe(50);
    expect(spy).toHaveReceivedEventDetail({ value: 50 });
    await expect.poll(() => queryPartIn(host, "root").getAttribute("data-size")).toBe("50");
  });

  it("moves with the keyboard and emits each change", async () => {
    const { root, spyOnEvent } = await render(
      <qui-slider defaultValue={10} min={0} max={100} step={5} />,
    );
    const spy = spyOnEvent("valuechange");
    const host = slider(root);
    const input = queryControl<HTMLInputElement>(host, "input");

    await host.focusControl();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(async () => host.getValue()).toBe(15);
    await userEvent.keyboard("{ArrowUp}");
    await expect.poll(async () => host.getValue()).toBe(20);
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(async () => host.getValue()).toBe(15);
    await userEvent.keyboard("{Home}");
    await expect.poll(async () => host.getValue()).toBe(0);
    await userEvent.keyboard("{End}");
    await expect.poll(async () => host.getValue()).toBe(100);
    expect(spy).toHaveReceivedEventDetail({ value: 100 });
    expectFocusedDeep(input);
  });

  it("reverses the horizontal arrows in right-to-left text", async () => {
    const { root } = await render(
      <div dir="rtl">
        <qui-slider defaultValue={50} />
      </div>,
    );
    const host = slider(root);

    await host.focusControl();
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(async () => host.getValue()).toBe(51);
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(async () => host.getValue()).toBe(50);
  });

  it("moves vertically with the up and down keys", async () => {
    const { root } = await render(<qui-slider orientation="vertical" defaultValue={50} />);
    const host = slider(root);

    await host.focusControl();
    await userEvent.keyboard("{ArrowUp}");
    await expect.poll(async () => host.getValue()).toBe(51);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(async () => host.getValue()).toBe(50);
    expect(queryPartIn(host, "root")).toHaveAttribute("data-orientation", "vertical");
  });

  it("submits a single value and resets to its default", async () => {
    const { root } = await render(
      <form>
        <qui-slider name="gain" defaultValue={24} min={0} max={60} />
      </form>,
    );
    const form = resolveForm(root);
    const host = slider(root);

    expect(new FormData(form).get("gain")).toBe("24");
    await host.focusControl();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(async () => new FormData(form).get("gain")).toBe("25");

    form.reset();
    await expect.poll(async () => new FormData(form).get("gain")).toBe("24");
    expect(host.value).toBeUndefined();
  });

  it("uses two thumbs for a range and submits both values", async () => {
    const { root, spyOnEvent } = await render(
      <form>
        <qui-slider name="price" range defaultValue={20} defaultValueEnd={80} />
      </form>,
    );
    const form = resolveForm(root);
    const spy = spyOnEvent("valuechange");
    const host = slider(root);
    const inputs = queryParts<HTMLInputElement>(host, "input");
    const rootPart = queryPartIn(host, "root");

    expect(inputs).toHaveLength(2);
    expect(new FormData(form).getAll("price")).toEqual(["20", "80"]);
    await expect(host.getValue()).resolves.toEqual([20, 80]);
    expect(rootPart).toHaveAttribute("data-from", "20");
    expect(rootPart).toHaveAttribute("data-size", "60");

    inputs[0].focus();
    await userEvent.keyboard("{End}");
    await expect(host.getValue()).resolves.toEqual([80, 80]);
    expect(spy).toHaveReceivedEventDetail({ value: 80, endValue: 80 });
    await expect.poll(() => rootPart.getAttribute("data-from")).toBe("80");

    await userEvent.keyboard("{Home}");
    await expect(host.getValue()).resolves.toEqual([0, 80]);
    inputs[1].focus();
    await userEvent.keyboard("{Home}");
    await expect(host.getValue()).resolves.toEqual([0, 0]);
  });

  it("keeps a controlled value until the owner updates it", async () => {
    const { root, setProps, spyOnEvent } = await render(
      <qui-slider value={30} min={0} max={100} />,
    );
    const spy = spyOnEvent("valuechange");
    const host = slider(root);

    await host.focusControl();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(() => spy.events.length).toBe(1);
    expect(spy).toHaveReceivedEventDetail({ value: 31 });
    await expect(host.getValue()).resolves.toBe(30);
    await expect.poll(() => queryPartIn(host, "root").getAttribute("data-size")).toBe("30");

    await setProps({ value: 40 });
    await expect(host.getValue()).resolves.toBe(40);
    await expect.poll(() => queryPartIn(host, "root").getAttribute("data-size")).toBe("40");
  });

  it("restores a range from form state", async () => {
    const { root, waitForChanges } = await render(
      <qui-slider range name="range" defaultValue={10} defaultValueEnd={60} />,
    );
    const host = slider(root);
    const restore = Reflect.get(host, "formStateRestoreCallback") as (state: string) => void;

    restore.call(host, JSON.stringify(["25", "75"]));
    await waitForChanges();
    await expect(host.getValue()).resolves.toEqual([25, 75]);
  });

  it("blocks edits while disabled or read-only", async () => {
    const { root, setProps, spyOnEvent } = await render(<qui-slider defaultValue={25} disabled />);
    const spy = spyOnEvent("valuechange");
    const host = slider(root);

    expect(queryPartIn(host, "root")).toHaveAttribute("data-disabled");
    await expect(host.focusControl()).resolves.toBeUndefined();
    expect(queryControl<HTMLInputElement>(host, "input").disabled).toBe(true);

    await setProps({ disabled: false, readOnly: true });
    expect(queryPartIn(host, "root")).toHaveAttribute("data-readonly");
    queryControl<HTMLInputElement>(host, "input").focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(host.getValue()).resolves.toBe(25);
    expect(spy).toHaveReceivedEventTimes(0);
  });

  it("inherits invalid and disabled state from a field", async () => {
    const { root, waitForChanges } = await render(
      <qui-field invalid disabled required>
        <qui-field-label>Gain</qui-field-label>
        <qui-slider defaultValue={10} />
      </qui-field>,
    );
    await waitForChanges();
    const host = slider(root);
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(queryPartIn(host, "root")).toHaveAttribute("data-invalid");
    expect(queryPartIn(host, "root")).toHaveAttribute("data-disabled");
    expect(input.disabled).toBe(true);
    expect(input.required).toBe(true);
  });
});
