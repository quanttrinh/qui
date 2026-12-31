import { describe, expect, h, it, render } from "@stencil/vitest";
import { page, userEvent } from "vitest/browser";

import { queryControl, resolveHost } from "../../../tests/test-utils/component";
import { typeInto } from "../../../tests/test-utils/interactions";

async function mount(props: Record<string, unknown> = {}) {
  const rendered = await render(
    <form>
      <qui-otp-input name="code" {...props} />
    </form>,
  );
  const host = resolveHost<HTMLQuiOtpInputElement>(rendered.root, "qui-otp-input");
  return {
    ...rendered,
    host,
    form: resolveHost<HTMLFormElement>(rendered.root, "form"),
    input: queryControl<HTMLInputElement>(host, "input"),
    control: queryControl<HTMLElement>(host, "[part=control]"),
  };
}

/** The pixels across the middle of the control. */
async function middleRow(control: HTMLElement): Promise<{ row: Uint8ClampedArray; width: number }> {
  const base64 = await page.screenshot({ element: control, save: false });
  const image = await createImageBitmap(
    await (await fetch(`data:image/png;base64,${base64}`)).blob(),
  );
  const canvas = new OffscreenCanvas(image.width, image.height);
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new Error("Expected a canvas context");
  }
  context.drawImage(image, 0, 0);
  const row = context.getImageData(0, Math.round(image.height / 2), image.width, 1).data;
  return { row, width: image.width };
}

/** Finds the middle of the drawn character in each cell. Text ranges include `letter-spacing`. */
async function inkCenters(control: HTMLElement, cells: number): Promise<number[]> {
  const { row, width } = await middleRow(control);
  const scale = width / control.getBoundingClientRect().width;
  const cell = width / cells;
  return Array.from({ length: cells }, (_, index) => {
    const start = Math.ceil(index * cell + 3 * scale);
    const end = Math.floor((index + 1) * cell - 3 * scale);
    const ink: number[] = [];
    for (let x = start; x < end; x += 1) {
      if (Math.abs(row[x * 4] - row[start * 4]) > 60) {
        ink.push(x + 0.5);
      }
    }
    return (Math.min(...ink) + Math.max(...ink)) / 2 / scale;
  });
}

describe("qui-otp-input values", () => {
  it("is one native input that offers codes from messages", async () => {
    const { host, input } = await mount();

    expect(host.shadowRoot?.querySelectorAll("input")).toHaveLength(1);
    // Firefox does not know this value, so its property is empty.
    expect(input.getAttribute("autocomplete")).toBe("one-time-code");
    expect(input.inputMode).toBe("numeric");
    expect(input.type).toBe("text");
  });

  it("keeps leading zeros and stops at the code length", async () => {
    const { form, host, input } = await mount();

    await userEvent.type(input, "0a1b23456");

    expect(await host.getValue()).toBe("012345");
    expect(new FormData(form).get("code")).toBe("012345");
  });

  it("takes the digits from pasted text", async () => {
    const { input } = await mount();

    typeInto(input, "Code: 012-345");

    expect(input.value).toBe("012345");
  });

  it("replaces a character when typing over it", async () => {
    const { input } = await mount({ defaultValue: "123456" });

    input.focus();
    input.setSelectionRange(2, 2);
    await userEvent.keyboard("9");

    expect(input.value).toBe("129456");
    expect(input.selectionStart).toBe(3);
  });

  it("accepts letters and normalizes their case", async () => {
    const { input } = await mount({ alphanumeric: true, codeLength: 4, textCase: "uppercase" });

    await userEvent.type(input, "a-1b2c");

    expect(input.inputMode).toBe("text");
    expect(input.value).toBe("A1B2");
  });

  it("emits each edit, so an app can submit a full code", async () => {
    const { input, spyOnEvent } = await mount({ codeLength: 2 });
    const spy = spyOnEvent("valuechange");

    await userEvent.type(input, "123");

    expect(spy).toHaveReceivedEventTimes(2);
    expect(spy).toHaveReceivedEventDetail({ value: "12" });
  });

  it("returns to its default on reset", async () => {
    const { form, input } = await mount({ defaultValue: "123456" });

    typeInto(input, "9");
    form.reset();

    expect(input.value).toBe("123456");
  });

  it("falls back to six characters for an unusable length", async () => {
    const { input } = await mount({ codeLength: 0 });

    typeInto(input, "12345678");

    expect(input.value).toBe("123456");
  });

  it("cuts the value when the length becomes shorter", async () => {
    const { host, input, waitForChanges } = await mount({ defaultValue: "123456" });

    host.codeLength = 4;
    await waitForChanges();

    expect(input.value).toBe("1234");
  });
});

describe("qui-otp-input validity", () => {
  it("reports an incomplete code", async () => {
    const { form, host, waitForChanges } = await mount({ value: "123" });
    expect(form.checkValidity()).toBe(false);

    host.value = "123456";
    await waitForChanges();
    expect(form.checkValidity()).toBe(true);
  });

  it("is only missing a value when required", async () => {
    const { form, host, waitForChanges } = await mount();
    expect(form.checkValidity()).toBe(true);

    host.required = true;
    await waitForChanges();
    expect(form.checkValidity()).toBe(false);
  });
});

describe("qui-otp-input layout", () => {
  it.each([6, 8])("centers each of %i characters in its cell", async (codeLength) => {
    const { control, root } = await mount({ codeLength, defaultValue: "0".repeat(codeLength) });
    root.style.inlineSize = "320px";
    const { width } = control.getBoundingClientRect();

    const centers = await inkCenters(control, codeLength);

    expect(width).toBeLessThanOrEqual(320);
    const cell = width / codeLength;
    centers.forEach((center, index) => {
      expect(Math.abs(center - (index + 0.5) * cell)).toBeLessThan(1.5);
    });
  });

  it("does not scroll when full", async () => {
    const { control, input } = await mount();

    await userEvent.type(input, "123456");

    expect(input.scrollLeft).toBe(0);
    expect(control.scrollLeft).toBe(0);
  });

  it("keeps its width in a flex row and its order in right-to-left pages", async () => {
    const { control, input, root } = await mount();
    root.style.display = "flex";
    root.dir = "rtl";

    expect(control.getBoundingClientRect().width).toBeCloseTo(6 * 44 + 1, 0);
    expect(getComputedStyle(input).direction).toBe("ltr");
  });
});

describe("qui-otp-input selection", () => {
  it("highlights the characters but not the space between them", async () => {
    const { control, input } = await mount({ defaultValue: "888888" });
    input.focus();
    input.setSelectionRange(0, 0);
    const before = await middleRow(control);
    input.select();
    const after = await middleRow(control);

    // Leaves out the first cell, where the caret was.
    const cell = before.width / 6;
    const changed = Array.from({ length: before.width }, (_, x) => x).filter(
      (x) => x > cell && Math.abs(before.row[x * 4] - after.row[x * 4]) > 8,
    );
    const distances = changed.map((x) => Math.abs((((x + 0.5) / cell) % 1) - 0.5));
    expect(changed.length).toBeGreaterThan(0);
    expect(Math.max(...distances)).toBeLessThan(0.35);
  });
});
