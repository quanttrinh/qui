import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import {
  queryControl,
  queryHost,
  queryPartIn,
  resolveForm,
  resolveHost,
} from "../../../tests/test-utils/component";
import { waitForShadowStyles } from "../../../tests/test-utils/dom-ready";
import { expectFocusedDeep } from "../../../tests/test-utils/interactions";

function queryRequiredIndicator(root: HTMLElement): HTMLElement {
  return queryPartIn(
    resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox"),
    "required-indicator",
  );
}

describe("qui-checkbox", () => {
  it("toggles, updates its state, and emits checkedchange", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-checkbox value="yes">Check me</qui-checkbox>,
    );
    const spy = spyOnEvent("checkedchange");
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const input = queryControl<HTMLInputElement>(host, "input");

    input.click();
    await waitForChanges();

    expect(spy).toHaveReceivedEventDetail({ checked: true });
    expect(queryPartIn(host, "root")).toHaveAttribute("data-state", "checked");
    expect(input.checked).toBe(true);
  });

  it("returns the live checked state for uncontrolled edits", async () => {
    const { root, waitForChanges } = await render(
      <qui-checkbox value="yes">Check me</qui-checkbox>,
    );
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const input = queryControl<HTMLInputElement>(host, "input");

    await expect(host.getChecked()).resolves.toBe(false);

    input.click();
    await waitForChanges();

    await expect(host.getChecked()).resolves.toBe(true);
  });

  it("reflects its form name and submits through FormData", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-checkbox name="consent" value="yes">
          Check me
        </qui-checkbox>
      </form>,
    );
    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const input = queryControl<HTMLInputElement>(host, "input");

    input.click();
    await waitForChanges();

    expect(host.getAttribute("name")).toBe("consent");
    expect(new FormData(form).get("consent")).toBe("yes");

    host.name = "agreement";
    await waitForChanges();

    expect(host.getAttribute("name")).toBe("agreement");
    expect(new FormData(form).get("agreement")).toBe("yes");
  });

  it("renders a required indicator and requires the input", async () => {
    const { root, waitForChanges } = await render(<qui-checkbox required>Check me</qui-checkbox>);

    await waitForChanges();

    const indicator = queryRequiredIndicator(root);
    const input = queryControl<HTMLInputElement>(
      resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox"),
      "input",
    );

    expect(indicator).toHaveAttribute("data-required");
    expect(indicator).toHaveTextContent("*");
    expect(indicator).toHaveAttribute("aria-hidden", "true");
    expect(input.required).toBe(true);
  });

  it("inherits required state from a wrapping qui-field", async () => {
    const { root, waitForChanges } = await render(
      <qui-field required>
        <qui-checkbox>Check me</qui-checkbox>
      </qui-field>,
    );

    await waitForChanges();

    const indicator = queryRequiredIndicator(root);

    expect(indicator).toHaveAttribute("data-required");
    expect(
      queryControl<HTMLInputElement>(
        resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox"),
        "input",
      ).required,
    ).toBe(true);
  });

  it("updates the indicator when required changes", async () => {
    const { root, waitForChanges } = await render(<qui-checkbox required>Check me</qui-checkbox>);
    await waitForChanges();
    expect(queryRequiredIndicator(root)).toHaveAttribute("data-required");

    (root as HTMLElement & { required: boolean }).required = false;
    await waitForChanges();

    expect(queryRequiredIndicator(root)).not.toHaveAttribute("data-required");
    expect(
      queryControl<HTMLInputElement>(
        resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox"),
        "input",
      ).required,
    ).toBe(false);
  });

  it("hides the indicator for optional checkboxes", async () => {
    const { root, waitForChanges } = await render(<qui-checkbox>Check me</qui-checkbox>);

    await waitForChanges();
    await waitForShadowStyles(resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox"));

    const indicator = queryRequiredIndicator(root);

    expect(indicator).not.toHaveAttribute("data-required");
    expect(indicator).toHaveTextContent("*");
    expect(indicator).toHaveAttribute("aria-hidden", "true");
    expect(getComputedStyle(indicator).display).toBe("none");
  });

  it("renders the indeterminate state and clears it on click", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-checkbox indeterminate>Check me</qui-checkbox>,
    );
    const spy = spyOnEvent("checkedchange");
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(queryPartIn(host, "root")).toHaveAttribute("data-state", "indeterminate");
    expect(input.indeterminate).toBe(true);

    input.click();
    await waitForChanges();

    expect(spy).toHaveReceivedEventDetail({ checked: true });
    expect(queryPartIn(host, "root")).toHaveAttribute("data-state", "indeterminate");
  });
});

describe("qui-checkbox interaction and validation", () => {
  it("focuses the native input from constraint validation", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-checkbox name="consent" required>
          Check me
        </qui-checkbox>
      </form>,
    );
    await waitForChanges();

    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(form.reportValidity()).toBe(false);
    expectFocusedDeep(input);
  });

  it("keeps the visual control hoverable and clickable through the overlay", async () => {
    const { root, waitForChanges } = await render(<qui-checkbox>Accept</qui-checkbox>);
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const control = queryPartIn(host, "control");
    const input = queryControl<HTMLInputElement>(host, "input");
    control.style.setProperty("transition", "none", "important");
    host.style.setProperty("--qui-checkbox-hover-outline-color", "rgb(30, 31, 32)");

    await userEvent.hover(control);

    expect(getComputedStyle(control).borderTopColor).toBe("rgb(30, 31, 32)");

    await userEvent.click(control);
    await waitForChanges();

    expect(input.checked).toBe(true);

    await userEvent.unhover(control);
  });

  it("focuses the native input when required by a wrapping qui-field", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-field required>
          <qui-checkbox name="consent">Check me</qui-checkbox>
        </qui-field>
      </form>,
    );
    await waitForChanges();

    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.required).toBe(true);
    expect(host.matches(":invalid")).toBe(true);
    expect(form.reportValidity()).toBe(false);
    expectFocusedDeep(input);
  });

  it("clears validity when the field requirement is removed or disabled", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-field required>
          <qui-checkbox name="consent">Check me</qui-checkbox>
        </qui-field>
      </form>,
    );
    await waitForChanges();

    const form = resolveForm(root);
    const field = queryHost<HTMLQuiFieldElement>(root, "qui-field");
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");

    expect(host.matches(":invalid")).toBe(true);

    field.required = false;
    await waitForChanges();

    expect(host.matches(":invalid")).toBe(false);
    expect(form.reportValidity()).toBe(true);

    field.required = true;
    await waitForChanges();
    expect(host.matches(":invalid")).toBe(true);

    host.setAttribute("disabled", "");
    await waitForChanges();

    expect(host.matches(":invalid")).toBe(false);
    expect(form.reportValidity()).toBe(true);
  });

  it("restores checked state from form state", async () => {
    const { root, waitForChanges } = await render(<qui-checkbox value="on">Check me</qui-checkbox>);
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const input = queryControl<HTMLInputElement>(host, "input");
    const restore = Reflect.get(host, "formStateRestoreCallback") as (state: string) => void;

    restore.call(host, JSON.stringify([]));
    await waitForChanges();
    expect(input.checked).toBe(false);

    restore.call(host, JSON.stringify(["on"]));
    await waitForChanges();
    expect(input.checked).toBe(true);
  });

  it("focuses the internal native input", async () => {
    const { root, waitForChanges } = await render(<qui-checkbox>Check me</qui-checkbox>);
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const input = queryControl<HTMLInputElement>(host, "input");

    await host.focusControl();
    await waitForChanges();

    expectFocusedDeep(input);
  });
});

describe("qui-checkbox colors", () => {
  it("shows the disabled cursor over the label", async () => {
    const { root } = await render(<qui-checkbox disabled>Label</qui-checkbox>);

    await expect
      .poll(() => getComputedStyle(queryPartIn(root, "label")).cursor)
      .toBe("not-allowed");
  });

  it("applies checked, outline, and label color custom properties", async () => {
    const { root } = await render(<qui-checkbox checked>Accept</qui-checkbox>);
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const control = queryPartIn(host, "control");
    const label = queryPartIn(host, "label");
    control.style.setProperty("transition", "none", "important");

    host.style.setProperty("--qui-checkbox-checked-color", "rgb(1, 2, 3)");
    host.style.setProperty("--qui-checkbox-checked-text-color", "rgb(4, 5, 6)");
    host.style.setProperty("--qui-checkbox-label-color", "rgb(7, 8, 9)");
    host.style.setProperty("--qui-checkbox-outline-color", "rgb(10, 11, 12)");

    expect(getComputedStyle(control).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(control).borderTopColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(control).color).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(label).color).toBe("rgb(7, 8, 9)");
  });

  it("applies the unchecked outline color", async () => {
    const { root } = await render(<qui-checkbox>Accept</qui-checkbox>);
    const host = resolveHost<HTMLQuiCheckboxElement>(root, "qui-checkbox");
    const control = queryPartIn(host, "control");
    control.style.setProperty("transition", "none", "important");

    host.style.setProperty("--qui-checkbox-outline-color", "rgb(20, 21, 22)");

    expect(getComputedStyle(control).borderTopColor).toBe("rgb(20, 21, 22)");
  });
});
