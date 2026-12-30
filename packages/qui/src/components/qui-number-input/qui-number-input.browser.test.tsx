import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import { queryControl, resolveHost } from "../../../tests/test-utils/component";
import { typeInto } from "../../../tests/test-utils/interactions";

/** A form reports these, but does not expose them. */
function internalsOf(host: HTMLQuiNumberInputElement): ElementInternals {
  return Reflect.get(host, "internals") as ElementInternals;
}

describe("qui-number-input values", () => {
  it("resets to its default and submits a plain number", async () => {
    const { root } = await render(
      <form>
        <qui-number-input name="amount" numberLocale="en-US" defaultValue={1234.5} />
      </form>,
    );
    const form = resolveHost<HTMLFormElement>(root, "form");
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "7");
    expect(new FormData(form).get("amount")).toBe("7");

    form.reset();
    expect(input.value).toBe("1,234.5");
    expect(new FormData(form).get("amount")).toBe("1234.5");
    expect(host.value).toBeUndefined();
  });

  it("displays locale number values and exposes a plain decimal", async () => {
    const { root } = await render(
      <form>
        <qui-number-input name="amount" numberLocale="de-DE" value="1234,5" />
      </form>,
    );
    const form = resolveHost<HTMLFormElement>(root, "form");
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.value).toBe("1.234,5");
    expect(new FormData(form).get("amount")).toBe("1234.5");
  });

  it("accepts negative decimals in number inputs", async () => {
    const { root } = await render(<qui-number-input step="any" value={-1.5} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.type).toBe("text");
    expect(input.value).toBe("-1.5");
  });

  it("shows and submits a year without grouping", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-number-input numberLocale="en-US" noGrouping value={2027} />,
    );
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.value).toBe("2027");
    expect(await host.getValue()).toBe("2027");

    await setProps({ noGrouping: false });
    await waitForChanges();

    expect(input.value).toBe("2,027");
  });

  it("filters invalid text from number inputs", async () => {
    const { root, setProps, waitForChanges } = await render(<qui-number-input value={3} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    await setProps({ value: "3ssss" });
    await waitForChanges();

    expect(input.value).toBe("3");
    expect(await host.getValue()).toBe("3");
  });

  it("filters disallowed characters from number inputs", async () => {
    const { root, waitForChanges } = await render(<qui-number-input />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "1s2.34");
    await waitForChanges();

    expect(input.value).toBe("12.34");

    typeInto(input, "-5");
    await waitForChanges();

    expect(input.value).toBe("-5");
  });
});

describe("qui-number-input constraints", () => {
  it.each([
    { value: 5, flag: "rangeOverflow" },
    { value: 0, flag: "rangeUnderflow" },
    { value: 1.5, flag: "stepMismatch" },
  ] as const)("reports $flag in the browser's words", async ({ flag, value }) => {
    const { root } = await render(<qui-number-input value={value} min={1} max={3} step={1} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const native = document.createElement("input");
    Object.assign(native, { type: "number", min: "1", max: "3", step: "1", value: String(value) });

    expect(internalsOf(host).validity[flag]).toBe(true);
    expect(native.validationMessage).not.toBe("");
    expect(internalsOf(host).validationMessage).toBe(native.validationMessage);
  });

  it("accepts any decimal without a step", async () => {
    const { root } = await render(<qui-number-input value={1.25} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");

    expect(internalsOf(host).validity.valid).toBe(true);
  });

  it("shows a keyboard with a decimal separator", async () => {
    const { root } = await render(<qui-number-input />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.inputMode).toBe("decimal");
  });

  it("accepts only whole numbers with integer", async () => {
    const { root } = await render(<qui-number-input integer />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.inputMode).toBe("numeric");
    typeInto(input, "1.5");
    expect(input.value).toBe("1");
  });

  it("validates number constraints through the form", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-number-input name="qty" value={5} min={1} max={3} step={1} />
      </form>,
    );
    const form = root instanceof HTMLFormElement ? root : root.querySelector("form");
    if (!(form instanceof HTMLFormElement)) {
      throw new TypeError("Expected a form");
    }
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.type).toBe("text");
    expect(input.hasAttribute("min")).toBe(false);
    expect(input.hasAttribute("max")).toBe(false);
    expect(input.hasAttribute("step")).toBe(false);
    expect(form.checkValidity()).toBe(false);

    host.value = 2;
    await waitForChanges();

    expect(form.checkValidity()).toBe(true);
  });

  it("reports range underflow and step mismatch", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-number-input name="qty" value={0.5} min={1} max={3} step={1} />
      </form>,
    );
    const form = root instanceof HTMLFormElement ? root : root.querySelector("form");
    if (!(form instanceof HTMLFormElement)) {
      throw new TypeError("Expected a form");
    }
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");

    expect(form.checkValidity()).toBe(false);

    host.value = 1.5;
    await waitForChanges();
    expect(form.checkValidity()).toBe(false);

    host.value = 2;
    await waitForChanges();
    expect(form.checkValidity()).toBe(true);
  });

  it("updates stepper availability while typing", async () => {
    const { root, waitForChanges } = await render(<qui-number-input value={1} min={1} max={3} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");
    const decrement = queryControl<HTMLButtonElement>(host, "[part=decrement-trigger]");

    typeInto(input, "3");
    await waitForChanges();
    expect(increment.disabled).toBe(true);
    expect(decrement.disabled).toBe(false);

    typeInto(input, "1");
    await waitForChanges();
    expect(increment.disabled).toBe(false);
    expect(decrement.disabled).toBe(true);
  });

  it("disables the stepper when the input is disabled", async () => {
    const { root } = await render(<qui-number-input value={1} disabled />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");
    const decrement = queryControl<HTMLButtonElement>(host, "[part=decrement-trigger]");

    expect(increment.disabled).toBe(true);
    expect(decrement.disabled).toBe(true);
  });
});

describe("qui-number-input stepping", () => {
  it("steps number inputs and respects min/max", async () => {
    const { root, waitForChanges } = await render(
      <qui-number-input value={2} min={1} max={3} step={1} />,
    );
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");
    const decrement = queryControl<HTMLButtonElement>(host, "[part=decrement-trigger]");

    increment.click();
    await waitForChanges();
    expect(input.value).toBe("3");
    expect(increment.disabled).toBe(true);

    decrement.click();
    await waitForChanges();
    expect(input.value).toBe("2");
  });

  it("supports step any for number inputs", async () => {
    const { root, waitForChanges } = await render(<qui-number-input step="any" value={1.5} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");
    const decrement = queryControl<HTMLButtonElement>(host, "[part=decrement-trigger]");

    expect(input.type).toBe("text");

    increment.click();
    await waitForChanges();
    expect(input.value).toBe("2.5");

    decrement.click();
    await waitForChanges();
    expect(input.value).toBe("1.5");
  });

  it("snaps stepper values to the step grid", async () => {
    const { root, waitForChanges } = await render(<qui-number-input value={1.5} step={1} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");
    const decrement = queryControl<HTMLButtonElement>(host, "[part=decrement-trigger]");

    increment.click();
    await waitForChanges();
    expect(input.value).toBe("2");

    decrement.click();
    await waitForChanges();
    expect(input.value).toBe("1");
  });

  it("reads a numeric step from an attribute", async () => {
    const { root, waitForChanges } = await render(<qui-number-input value={0} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");

    host.setAttribute("step", "2");
    await waitForChanges();

    increment.click();
    await waitForChanges();
    expect(input.value).toBe("2");
  });

  it("falls back to one for a zero step", async () => {
    const { root, waitForChanges } = await render(<qui-number-input value={0} step={0} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");

    increment.click();
    await waitForChanges();
    expect(input.value).toBe("1");
  });

  it("falls back to one for a negative step", async () => {
    const { root, waitForChanges } = await render(<qui-number-input value={0} step={-1} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");

    increment.click();
    await waitForChanges();
    expect(input.value).toBe("1");
  });

  it("falls back to one for an empty step attribute", async () => {
    const { root, waitForChanges } = await render(<qui-number-input value={0} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");

    host.setAttribute("step", "");
    await waitForChanges();

    increment.click();
    await waitForChanges();
    expect(input.value).toBe("1");
  });

  it("falls back to one for an invalid step attribute", async () => {
    const { root, waitForChanges } = await render(<qui-number-input value={0} />);
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");

    host.setAttribute("step", "invalid");
    await waitForChanges();

    increment.click();
    await waitForChanges();
    expect(input.value).toBe("1");
  });

  it("steps a number input with a real click", async () => {
    const { root, waitForChanges } = await render(
      h("qui-number-input", { value: 2, min: 1, max: 3 }),
    );
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const increment = queryControl<HTMLButtonElement>(host, "[part=increment-trigger]");

    await userEvent.click(increment);
    await waitForChanges();

    expect(input.value).toBe("3");
    expect(increment.disabled).toBe(true);
  });
});

describe("qui-number-input typing", () => {
  it("keeps the caret when typing a leading decimal separator", async () => {
    const { root, waitForChanges } = await render(h("qui-number-input", {}));
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    await userEvent.type(input, ".5");
    await waitForChanges();

    expect(input.value).toBe("0.5");
    expect(input.selectionStart).toBe(3);
  });

  it("keeps the caret when typing a leading negative decimal", async () => {
    const { root, waitForChanges } = await render(h("qui-number-input", {}));
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    await userEvent.type(input, "-.5");
    await waitForChanges();

    expect(input.value).toBe("-0.5");
    expect(input.selectionStart).toBe(4);
  });

  it("accepts a leading locale decimal separator", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      h("qui-number-input", { numberLocale: "de-DE" }),
    );
    const spy = spyOnEvent("valuechange");
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    await waitForChanges();
    typeInto(input, ",5");
    await waitForChanges();

    expect(input.value).toBe(",5");
    expect(spy).toHaveReceivedEventDetail({ value: "0.5", formattedValue: ",5" });
  });

  it("allows a partial negative number while editing", async () => {
    const { root, waitForChanges } = await render(
      h("form", null, h("qui-number-input", { name: "qty" })),
    );
    const form = root instanceof HTMLFormElement ? root : root.querySelector("form");
    if (!(form instanceof HTMLFormElement)) {
      throw new TypeError("Expected a form");
    }
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    await userEvent.click(input);
    await userEvent.keyboard("-");
    await waitForChanges();

    expect(input.value).toBe("-");
    expect(form.checkValidity()).toBe(true);

    input.blur();
    await waitForChanges();

    expect(form.checkValidity()).toBe(false);
    expect(internalsOf(host).validity.badInput).toBe(true);
    expect(internalsOf(host).validationMessage).not.toBe("");
  });

  it("accepts decimal input through the keyboard", async () => {
    const { root, waitForChanges } = await render(h("qui-number-input", {}));
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    await userEvent.type(input, "12.5");
    await waitForChanges();

    expect(input.value).toBe("12.5");
  });
});

describe("qui-number-input keyboard", () => {
  it("steps with the arrow keys within its limits, and reports each edit", async () => {
    const { root, spyOnEvent } = await render(<qui-number-input value={2} max={3} />);
    const spy = spyOnEvent("valuechange");
    const input = queryControl<HTMLInputElement>(
      resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input"),
      "input",
    );
    input.focus();

    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(input.value).toBe("3");
    expect(spy.events).toHaveLength(1);

    await userEvent.keyboard("{ArrowDown}");
    expect(input.value).toBe("2");
  });

  it("does not step a read-only number", async () => {
    const { root } = await render(<qui-number-input value={2} readOnly />);
    const input = queryControl<HTMLInputElement>(
      resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input"),
      "input",
    );
    input.focus();

    await userEvent.keyboard("{ArrowUp}");

    expect(input.value).toBe("2");
  });

  it("tells screen readers the number and its limits", async () => {
    const { root } = await render(
      <qui-number-input value={1234.5} min={0} max={2000} numberLocale="de-DE" />,
    );
    const host = resolveHost<HTMLQuiNumberInputElement>(root, "qui-number-input");
    const input = queryControl<HTMLInputElement>(host, "[role=spinbutton]");

    expect(input).toHaveAttribute("aria-valuemin", "0");
    expect(input).toHaveAttribute("aria-valuemax", "2000");
    expect(input).toHaveAttribute("aria-valuenow", "1234.5");
    expect(input).toHaveAttribute("aria-valuetext", "1.234,5");

    typeInto(input, "");
    expect(input).not.toHaveAttribute("aria-valuenow");
    expect(input).not.toHaveAttribute("aria-valuetext");
    for (const button of host.shadowRoot?.querySelectorAll("button") ?? []) {
      expect(button).toHaveAttribute("aria-hidden", "true");
      expect(button.tabIndex).toBe(-1);
    }
  });
});
