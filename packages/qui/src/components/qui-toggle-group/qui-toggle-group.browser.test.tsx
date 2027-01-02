import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import { queryPartIn, resolveForm, resolveHost } from "../../../tests/test-utils/component";
import { expectFocusedDeep } from "../../../tests/test-utils/interactions";

function group(root: HTMLElement): HTMLQuiToggleGroupElement {
  return resolveHost<HTMLQuiToggleGroupElement>(root, "qui-toggle-group");
}

function toggleButtons(host: HTMLElement): HTMLButtonElement[] {
  return [...host.querySelectorAll("qui-toggle")].map((toggle) =>
    queryPartIn<HTMLButtonElement>(toggle, "toggle"),
  );
}

describe("qui-toggle-group", () => {
  it("selects one toggle and emits the pressed values", async () => {
    const { root, spyOnEvent } = await render(
      <qui-toggle-group defaultValue="a" accessibleLabel="View">
        <qui-toggle value="a">Pre-fader</qui-toggle>
        <qui-toggle value="b">Post-fader</qui-toggle>
      </qui-toggle-group>,
    );
    const spy = spyOnEvent("valuechange");
    const host = group(root);
    const [first, second] = toggleButtons(host);

    expect(first).toHaveAttribute("aria-pressed", "true");
    expect(second).toHaveAttribute("aria-pressed", "false");
    expect(queryPartIn(host, "root")).toHaveAttribute("aria-label", "View");

    await userEvent.click(second);
    await expect(host.getValue()).resolves.toEqual(["b"]);
    expect(spy).toHaveReceivedEventDetail({ value: ["b"] });
    await expect.poll(() => first.getAttribute("aria-pressed")).toBe("false");
    expect(second).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(second);
    await expect(host.getValue()).resolves.toEqual(["b"]);
    expect(spy).toHaveReceivedEventTimes(1);
  });

  it("toggles several values and submits them under its name", async () => {
    const { root } = await render(
      <form>
        <qui-toggle-group name="solo" multiple defaultValue={["a"]}>
          <qui-toggle value="a">Mute</qui-toggle>
          <qui-toggle value="b">Solo</qui-toggle>
        </qui-toggle-group>
      </form>,
    );
    const form = resolveForm(root);
    const host = group(root);
    const [, second] = toggleButtons(host);

    await userEvent.click(second);
    await expect(host.getValue()).resolves.toEqual(["a", "b"]);
    expect(new FormData(form).getAll("solo")).toEqual(["a", "b"]);

    await userEvent.click(toggleButtons(host)[0]);
    await expect(host.getValue()).resolves.toEqual(["b"]);
    expect(new FormData(form).getAll("solo")).toEqual(["b"]);

    form.reset();
    await expect(host.getValue()).resolves.toEqual(["a"]);
    expect(new FormData(form).getAll("solo")).toEqual(["a"]);
  });

  it("moves focus and selection with the arrow keys in single mode", async () => {
    const { root } = await render(
      <qui-toggle-group defaultValue="a">
        <qui-toggle value="a">A</qui-toggle>
        <qui-toggle value="b">B</qui-toggle>
        <qui-toggle value="c">C</qui-toggle>
      </qui-toggle-group>,
    );
    const host = group(root);
    const [first, second, third] = toggleButtons(host);

    first.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(host.getValue()).resolves.toEqual(["b"]);
    expectFocusedDeep(second);
    await userEvent.keyboard("{End}");
    await expect(host.getValue()).resolves.toEqual(["c"]);
    expectFocusedDeep(third);
    await userEvent.keyboard("{Home}");
    await expect(host.getValue()).resolves.toEqual(["a"]);
    expectFocusedDeep(first);
  });

  it("keeps keyboard focus only in multiple mode", async () => {
    const { root } = await render(
      <qui-toggle-group multiple defaultValue={["a"]}>
        <qui-toggle value="a">Mute</qui-toggle>
        <qui-toggle value="b">Solo</qui-toggle>
      </qui-toggle-group>,
    );
    const host = group(root);
    const [first, second] = toggleButtons(host);

    first.focus();
    await userEvent.keyboard("{ArrowRight}");
    expectFocusedDeep(second);
    await expect(host.getValue()).resolves.toEqual(["a"]);
  });

  it("keeps a controlled value until the owner updates it", async () => {
    const { root, setProps, spyOnEvent } = await render(
      <qui-toggle-group value="a">
        <qui-toggle value="a">A</qui-toggle>
        <qui-toggle value="b">B</qui-toggle>
      </qui-toggle-group>,
    );
    const spy = spyOnEvent("valuechange");
    const host = group(root);
    const [first, second] = toggleButtons(host);

    await userEvent.click(second);
    await expect.poll(() => spy.events.length).toBe(1);
    expect(spy).toHaveReceivedEventDetail({ value: ["b"] });
    await expect(host.getValue()).resolves.toEqual(["a"]);
    expect(first).toHaveAttribute("aria-pressed", "true");

    await setProps({ value: ["b"] });
    await expect(host.getValue()).resolves.toEqual(["b"]);
    expect(second).toHaveAttribute("aria-pressed", "true");
  });

  it("skips disabled toggles and ignores read-only groups", async () => {
    const { root, setProps, spyOnEvent } = await render(
      <qui-toggle-group defaultValue="a">
        <qui-toggle value="a">A</qui-toggle>
        <qui-toggle value="b" disabled>
          B
        </qui-toggle>
      </qui-toggle-group>,
    );
    const spy = spyOnEvent("valuechange");
    const host = group(root);
    const [, second] = toggleButtons(host);

    expect(second).toBeDisabled();
    second.click();
    await expect(host.getValue()).resolves.toEqual(["a"]);

    await setProps({ readOnly: true });
    const [first] = toggleButtons(host);
    await userEvent.click(first);
    expect(spy).toHaveReceivedEventTimes(0);
    expect(queryPartIn(host, "root")).toHaveAttribute("data-readonly");
  });

  it("validates a required group through the form", async () => {
    const { root } = await render(
      <form>
        <qui-toggle-group name="mode" required>
          <qui-toggle value="a">A</qui-toggle>
        </qui-toggle-group>
      </form>,
    );
    const form = resolveForm(root);
    const host = group(root);

    expect(form.checkValidity()).toBe(false);
    await userEvent.click(toggleButtons(host)[0]);
    await expect.poll(() => form.checkValidity()).toBe(true);
  });

  it("marks the group invalid when the prop is set", async () => {
    const { root } = await render(
      <qui-toggle-group invalid>
        <qui-toggle value="a">A</qui-toggle>
      </qui-toggle-group>,
    );

    expect(queryPartIn(group(root), "root")).toHaveAttribute("data-invalid");
  });

  it("restores form state and inherits field state", async () => {
    const { root, waitForChanges } = await render(
      <qui-field disabled invalid>
        <qui-toggle-group name="mode" defaultValue="a">
          <qui-toggle value="a">A</qui-toggle>
          <qui-toggle value="b">B</qui-toggle>
        </qui-toggle-group>
      </qui-field>,
    );
    await waitForChanges();
    const host = group(root);
    expect(queryPartIn(host, "root")).toHaveAttribute("data-disabled");
    expect(queryPartIn(host, "root")).toHaveAttribute("data-invalid");

    const restore = Reflect.get(host, "formStateRestoreCallback") as (state: string) => void;
    restore.call(host, JSON.stringify(["b"]));
    await expect(host.getValue()).resolves.toEqual(["b"]);
  });
});
