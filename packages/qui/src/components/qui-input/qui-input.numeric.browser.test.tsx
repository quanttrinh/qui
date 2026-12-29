import { describe, expect, h, it, render } from "@stencil/vitest";

import { queryControl, resolveHost } from "../../../tests/test-utils/component";
import { typeInto } from "../../../tests/test-utils/interactions";

describe("qui-input numeric", () => {
  it("strips non-numeric characters when input mode is numeric", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-input inputModeHint="numeric" mask="###-###" />,
    );
    const spy = spyOnEvent("valuechange");
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "12a3-4b5");
    await waitForChanges();

    expect(input.value).toBe("123-45");
    expect(spy).toHaveReceivedEventDetail({ value: "123-45", unmaskedValue: "12345" });
  });

  it("sanitizes controlled values in numeric mode", async () => {
    const { root, setProps, spyOnEvent, waitForChanges } = await render(
      <qui-input inputModeHint="numeric" value="a1b2" />,
    );
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const spy = spyOnEvent("valuechange");

    await setProps({ value: "c3d4" });
    await waitForChanges();

    expect(input.value).toBe("34");
    expect(host.value).toBe("c3d4");
    expect(spy).toHaveReceivedEventDetail({ value: "34", unmaskedValue: "34" });
  });

  it("sanitizes supported input types when the hint is set", async () => {
    const { root } = await render(
      <qui-input inputType="tel" inputModeHint="numeric" value="a1b2" />,
    );
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.value).toBe("12");
    expect(await host.getValue()).toBe("12");
  });

  it("filters url inputs when the hint is set", async () => {
    const { root } = await render(
      <qui-input inputType="url" inputModeHint="numeric" value="a1b2" />,
    );
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.value).toBe("12");
    expect(await host.getValue()).toBe("12");
  });

  it("does not apply numeric filtering on top of a mask", async () => {
    const { root } = await render(<qui-input inputModeHint="numeric" mask="???" value="a1b" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.value).toBe("a1b");
    expect(host.value).toBe("a1b");
  });

  it("re-sanitizes when the input mode changes", async () => {
    const { root, waitForChanges } = await render(<qui-input value="a1b2" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    host.inputModeHint = "numeric";
    await waitForChanges();

    expect(input.value).toBe("12");
    expect(await host.getValue()).toBe("12");
  });

  it("keeps a leading minus and strips separators in numeric mode", async () => {
    const { root, waitForChanges } = await render(<qui-input inputModeHint="numeric" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "-1.5,2");
    await waitForChanges();
    expect(input.value).toBe("-152");

    typeInto(input, "1-2");
    await waitForChanges();
    expect(input.value).toBe("12");
  });

  it("strips the minus when min is non-negative", async () => {
    const { root, waitForChanges } = await render(<qui-input inputModeHint="numeric" min={0} />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "-12");
    await waitForChanges();
    expect(input.value).toBe("12");
  });

  it("keeps the minus when min is negative", async () => {
    const { root, waitForChanges } = await render(<qui-input inputModeHint="numeric" min={-10} />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "-12");
    await waitForChanges();
    expect(input.value).toBe("-12");
  });

  it("normalizes leading zeros and repeated punctuation", async () => {
    const { root, waitForChanges } = await render(<qui-input inputModeHint="numeric" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "0123");
    await waitForChanges();
    expect(input.value).toBe("123");

    typeInto(input, "0");
    await waitForChanges();
    expect(input.value).toBe("0");

    typeInto(input, "-012");
    await waitForChanges();
    expect(input.value).toBe("-12");

    typeInto(input, "1--2");
    await waitForChanges();
    expect(input.value).toBe("12");
  });
});

describe("qui-input decimal", () => {
  it("only removes disallowed decimal characters", async () => {
    const { root, waitForChanges } = await render(<qui-input inputModeHint="decimal" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "-1.2.3,4x");
    await waitForChanges();
    expect(input.value).toBe("-1.2.3,4");

    typeInto(input, "1,25");
    await waitForChanges();
    expect(input.value).toBe("1,25");
  });

  it("keeps grouped decimal pastes unchanged", async () => {
    const { root, waitForChanges } = await render(<qui-input inputModeHint="decimal" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "1,234.56");
    await waitForChanges();
    expect(input.value).toBe("1,234.56");

    typeInto(input, "1.234,56");
    await waitForChanges();
    expect(input.value).toBe("1.234,56");

    typeInto(input, "1,234,567");
    await waitForChanges();
    expect(input.value).toBe("1,234,567");

    typeInto(input, "1.2.3");
    await waitForChanges();
    expect(input.value).toBe("1.2.3");
  });

  it("normalizes leading zeros and repeated punctuation", async () => {
    const { root, waitForChanges } = await render(<qui-input inputModeHint="decimal" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "00.5");
    await waitForChanges();
    expect(input.value).toBe("0.5");

    typeInto(input, "1..2");
    await waitForChanges();
    expect(input.value).toBe("1.2");

    typeInto(input, "1,,2");
    await waitForChanges();
    expect(input.value).toBe("1,2");

    typeInto(input, "-.5");
    await waitForChanges();
    expect(input.value).toBe("-0.5");
  });
});
