import { describe, expect, h, it, render } from "@stencil/vitest";

import { queryHost } from "../../../tests/test-utils/component";

/** A form reports these, but does not expose them. */
function internalsOf(root: HTMLElement, tag: string): ElementInternals {
  const host = root.localName === tag ? root : queryHost(root, tag);
  return Reflect.get(host, "internals") as ElementInternals;
}

function nativeMessage(html: string): string {
  const template = document.createElement("div");
  template.innerHTML = html;
  const control = template.firstElementChild as HTMLInputElement | HTMLSelectElement;
  return control.validationMessage;
}

describe("validation messages", () => {
  it.each([
    ["qui-select", "<select required></select>"],
    ["qui-combobox", "<select required></select>"],
    ["qui-radio-group", '<input type="radio" name="native" required>'],
  ])("uses the browser's message for a missing %s", async (tag, native) => {
    const { root } = await render(h(tag, { required: true }));
    const { validationMessage, validity } = internalsOf(root, tag);

    expect(validity.valueMissing).toBe(true);
    expect(validationMessage).not.toBe("");
    expect(validationMessage).toBe(nativeMessage(native));
  });

  it("uses the browser's message for an incomplete date", async () => {
    const { root } = await render(<qui-date-picker dateLocale="en-GB" value="31/02/2026" />);
    const { validationMessage, validity } = internalsOf(root, "qui-date-picker");

    expect(validity.badInput).toBe(true);
    expect(validationMessage).not.toBe("");
    expect(validationMessage).toBe(nativeMessage('<input type="date" required>'));
  });

  it.each(["qui-input", "qui-select", "qui-radio-group", "qui-checkbox", "qui-date-picker"])(
    "uses the field's error text for an invalid %s",
    async (tag) => {
      const { root, waitForChanges } = await render(
        <qui-field invalid>
          {h(tag, {})}
          <qui-field-error-text> Déjà pris </qui-field-error-text>
        </qui-field>,
      );
      await waitForChanges();

      expect(internalsOf(root, tag).validity.customError).toBe(true);
      expect(internalsOf(root, tag).validationMessage).toBe("Déjà pris");
    },
  );

  it("follows error text that appears after the field became invalid", async () => {
    const { root, waitForChanges } = await render(
      <qui-field invalid>
        <qui-input />
      </qui-field>,
    );
    await waitForChanges();
    expect(internalsOf(root, "qui-input").validationMessage).not.toBe("");

    const error = document.createElement("qui-field-error-text");
    error.textContent = "Trop court";
    root.append(error);
    await waitForChanges();

    expect(internalsOf(root, "qui-input").validationMessage).toBe("Trop court");
  });
});
