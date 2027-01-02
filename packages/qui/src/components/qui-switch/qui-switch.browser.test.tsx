import { describe, expect, h, it, render } from "@stencil/vitest";

import {
  queryControl,
  queryPartIn,
  resolveForm,
  resolveHost,
} from "../../../tests/test-utils/component";
import { expectFocusedDeep } from "../../../tests/test-utils/interactions";

describe("qui-switch", () => {
  it("toggles and emits a boolean", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-switch value="on">Enable</qui-switch>,
    );
    const spy = spyOnEvent("checkedchange");
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const input = queryControl<HTMLInputElement>(host, "input");

    input.click();
    await waitForChanges();

    expect(spy).toHaveReceivedEventDetail({ checked: true });
    expect(queryPartIn(host, "root")).toHaveAttribute("data-state", "checked");
    expect(input.checked).toBe(true);
    expect(input).toHaveAttribute("role", "switch");
  });

  it("returns the live checked state for uncontrolled edits", async () => {
    const { root, waitForChanges } = await render(<qui-switch value="on">Enable</qui-switch>);
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const input = queryControl<HTMLInputElement>(host, "input");

    await expect(host.getChecked()).resolves.toBe(false);

    input.click();
    await waitForChanges();

    await expect(host.getChecked()).resolves.toBe(true);
  });

  it("reflects its form name and submits through FormData", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-switch name="notify">Enable</qui-switch>
      </form>,
    );
    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const input = queryControl<HTMLInputElement>(host, "input");

    input.click();
    await waitForChanges();

    expect(host.getAttribute("name")).toBe("notify");
    expect(new FormData(form).get("notify")).toBe("on");

    host.name = "alerts";
    await waitForChanges();

    expect(host.getAttribute("name")).toBe("alerts");
    expect(new FormData(form).get("alerts")).toBe("on");
  });

  it("does not toggle when read-only", async () => {
    const { root, setProps, spyOnEvent, waitForChanges } = await render(
      <qui-switch readOnly>Enable</qui-switch>,
    );
    const spy = spyOnEvent("checkedchange");
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const input = queryControl<HTMLInputElement>(host, "input");

    input.click();
    await waitForChanges();

    expect(spy).toHaveReceivedEventTimes(0);
    expect(queryPartIn(host, "root")).toHaveAttribute("data-state", "unchecked");

    await setProps({ readOnly: false });
    input.click();
    await waitForChanges();
    expect(spy).toHaveReceivedEventTimes(1);
  });

  it("shows the required indicator when required", async () => {
    const { root, waitForChanges } = await render(<qui-switch required>Enable</qui-switch>);
    await waitForChanges();
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const indicator = queryPartIn(host, "required-indicator");

    expect(indicator).toHaveAttribute("data-required");
    expect(indicator).toHaveTextContent("*");
    expect(indicator).toHaveAttribute("aria-hidden", "true");
  });

  it("focuses the native input from constraint validation", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-switch name="consent" required>
          Enable
        </qui-switch>
      </form>,
    );
    await waitForChanges();

    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(form.reportValidity()).toBe(false);
    expectFocusedDeep(input);
  });

  it("focuses the native input when required by a wrapping qui-field", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-field required>
          <qui-switch name="consent">Enable</qui-switch>
        </qui-field>
      </form>,
    );
    await waitForChanges();

    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(host.matches(":invalid")).toBe(true);
    expect(form.reportValidity()).toBe(false);
    expectFocusedDeep(input);
  });

  it("restores checked state from form state", async () => {
    const { root, waitForChanges } = await render(<qui-switch value="on">Enable</qui-switch>);
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const input = queryControl<HTMLInputElement>(host, "input");
    const restore = Reflect.get(host, "formStateRestoreCallback") as (state: string) => void;

    restore.call(host, JSON.stringify(["on"]));
    await waitForChanges();
    expect(input.checked).toBe(true);

    restore.call(host, JSON.stringify([]));
    await waitForChanges();
    expect(input.checked).toBe(false);
  });

  it("focuses the internal native input", async () => {
    const { root, waitForChanges } = await render(<qui-switch>Enable</qui-switch>);
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const input = queryControl<HTMLInputElement>(host, "input");

    await host.focusControl();
    await waitForChanges();

    expectFocusedDeep(input);
  });
});

describe("qui-switch colors", () => {
  it("shows the disabled cursor over the label", async () => {
    const { root } = await render(<qui-switch disabled>Label</qui-switch>);

    await expect
      .poll(() => getComputedStyle(queryPartIn(root, "label")).cursor)
      .toBe("not-allowed");
  });

  it("slides the thumb without resizing it", async () => {
    const { root, waitForChanges } = await render(<qui-switch>Label</qui-switch>);
    const thumb = queryPartIn(root, "thumb");
    thumb.style.setProperty("transition", "none", "important");
    await expect.poll(() => thumb.getBoundingClientRect().width).toBeCloseTo(15);
    const before = thumb.getBoundingClientRect();

    queryPartIn<HTMLInputElement>(root, "input").click();
    await waitForChanges();

    const after = thumb.getBoundingClientRect();
    expect(after.width).toBeCloseTo(before.width);
    expect(after.left - before.left).toBeCloseTo(19);
  });

  it("applies track, thumb, and label color custom properties", async () => {
    const { root } = await render(<qui-switch checked>Wi-Fi</qui-switch>);
    const host = resolveHost<HTMLQuiSwitchElement>(root, "qui-switch");
    const control = queryPartIn(host, "control");
    const thumb = queryPartIn(host, "thumb");
    const label = queryPartIn(host, "label");
    control.style.setProperty("transition", "none", "important");
    thumb.style.setProperty("transition", "none", "important");

    host.style.setProperty("--qui-switch-checked-track-color", "rgb(1, 2, 3)");
    host.style.setProperty("--qui-switch-checked-thumb-color", "rgb(4, 5, 6)");
    host.style.setProperty("--qui-switch-label-color", "rgb(7, 8, 9)");

    expect(getComputedStyle(control).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(thumb).backgroundColor).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(label).color).toBe("rgb(7, 8, 9)");
  });
});
