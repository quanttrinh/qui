import { describe, expect, h, it, render } from "@stencil/vitest";

import { queryHost, resolveForm } from "../../../tests/test-utils/component";

interface Validated extends HTMLElement {
  readonly validity: ValidityState;
  readonly validationMessage: string;
}

const NATIVE_INPUT = "<input required>";
const NATIVE_SELECT = "<select required></select>";

function controlIn(root: HTMLElement, tag: string): Validated {
  return root.localName === tag ? (root as Validated) : queryHost<Validated>(root, tag);
}

function nativeMessage(html: string): string {
  const template = document.createElement("div");
  template.innerHTML = html;
  const control = template.firstElementChild as HTMLInputElement | HTMLSelectElement;
  return control.validationMessage;
}

describe("validity", () => {
  it.each([
    ["qui-input", NATIVE_INPUT],
    ["qui-textarea", "<textarea required></textarea>"],
    ["qui-number-input", NATIVE_INPUT],
    ["qui-date-picker", NATIVE_INPUT],
    ["qui-time-picker", NATIVE_INPUT],
    ["qui-otp-input", NATIVE_INPUT],
    ["qui-checkbox", '<input type="checkbox" required>'],
    ["qui-switch", '<input type="checkbox" required>'],
    ["qui-select", NATIVE_SELECT],
    ["qui-combobox", NATIVE_SELECT],
    ["qui-radio-group", '<input type="radio" name="native" required>'],
    ["qui-toggle-group", '<input type="radio" name="native" required>'],
  ])("tells why a missing %s is invalid, in the browser's words", async (tag, native) => {
    const { root } = await render(h(tag, { required: true }));
    const { validationMessage, validity } = controlIn(root, tag);

    expect(validity.valueMissing).toBe(true);
    expect(validationMessage).not.toBe("");
    expect(validationMessage).toBe(nativeMessage(native));
  });

  it("reports an incomplete date as bad input", async () => {
    const { root } = await render(<qui-date-picker dateLocale="en-GB" value="31/02/2026" />);
    const { validationMessage, validity } = controlIn(root, "qui-date-picker");

    expect(validity.badInput).toBe(true);
    expect(validationMessage).toBe(nativeMessage('<input type="date" required>'));
  });

  it("reports an incomplete time as bad input", async () => {
    const { root } = await render(<qui-time-picker timeLocale="en-GB" value="14:3" />);
    const { validationMessage, validity } = controlIn(root, "qui-time-picker");

    expect(validity.badInput).toBe(true);
    expect(validationMessage).toBe(nativeMessage('<input type="time" required>'));
  });

  it("gives the reason in the `invalid` event, which can hide the browser's message", async () => {
    const { root } = await render(
      <form>
        <qui-input name="email" required />
        <qui-number-input name="seats" min={5} value={2} />
      </form>,
    );
    const form = resolveForm(root);
    const reasons: unknown[] = [];
    form.addEventListener(
      "invalid",
      (event) => {
        event.preventDefault();
        const { name, validity } = event.target as HTMLInputElement;
        reasons.push([name, validity.valueMissing, validity.rangeUnderflow]);
      },
      { capture: true },
    );

    expect(form.reportValidity()).toBe(false);
    expect(reasons).toEqual([
      ["email", true, false],
      ["seats", false, true],
    ]);
  });

  it.each([
    "qui-input",
    "qui-textarea",
    "qui-select",
    "qui-combobox",
    "qui-radio-group",
    "qui-checkbox",
    "qui-date-picker",
    "qui-time-picker",
  ])("shows `invalid` on %s without changing its validity", async (tag) => {
    const { root, setProps } = await render(h(tag, { invalid: true }));
    const control = controlIn(root, tag);

    expect(control.shadowRoot?.querySelector('[aria-invalid="true"]')).not.toBeNull();
    expect(control.validity.valid).toBe(true);
    expect(control.validationMessage).toBe("");

    await setProps({ required: true });
    expect(control.validity.valueMissing).toBe(true);
    expect(control.validity.customError).toBe(false);
  });
});
