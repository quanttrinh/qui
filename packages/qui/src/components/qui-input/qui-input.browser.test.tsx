import { describe, expect, h, it, render } from "@stencil/vitest";

import {
  queryControl,
  queryHost,
  queryPartIn,
  resolveForm,
  resolveHost,
} from "../../../tests/test-utils/component";
import { nextFrame, waitForShadowStyles } from "../../../tests/test-utils/dom-ready";
import { expectFocusedDeep, typeInto } from "../../../tests/test-utils/interactions";

function highlight(element: Element): string {
  return getComputedStyle(element, "::selection").backgroundColor;
}

describe("qui-input", () => {
  it("applies a mask and emits both masked and unmasked values", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(<qui-input mask="###-###" />);
    const spy = spyOnEvent("valuechange");
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "123456");
    await waitForChanges();

    expect(input.value).toBe("123-456");
    expect(spy).toHaveReceivedEventDetail({ value: "123-456", unmaskedValue: "123456" });
  });

  it("returns the live value for uncontrolled edits", async () => {
    const { root, waitForChanges } = await render(<qui-input />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "hello");
    await waitForChanges();

    await expect(host.getValue()).resolves.toBe("hello");
  });

  it("accepts a native Maskito mask expression", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-input mask={[/\d/u, /\d/u, "-", /\d/u, /\d/u]} />,
    );
    const spy = spyOnEvent("valuechange");
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "1234");
    await waitForChanges();

    expect(input.value).toBe("12-34");
    expect(spy).toHaveReceivedEventDetail({ value: "12-34", unmaskedValue: "1234" });
  });

  it("applies a mask added to an initially unmasked input", async () => {
    const { root, setProps } = await render(<qui-input value="123456" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    expect(input.value).toBe("123456");

    await setProps({ mask: "###-###" });
    await expect.poll(() => input.value).toBe("123-456");

    typeInto(input, "999999");
    await expect.poll(() => input.value).toBe("999-999");
  });

  it("switches between token masks and Maskito masks", async () => {
    const { root, setProps } = await render(<qui-input mask="##-##" value="1234" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    expect(input.value).toBe("12-34");

    await setProps({ mask: [/\d/u, "/", /\d/u] });
    expect(input.value).toBe("1/2");

    await setProps({ mask: undefined });
    typeInto(input, "free text");
    expect(input.value).toBe("free text");
  });

  it("uses inputModeHint only as a keyboard hint", async () => {
    const { root } = await render(<qui-input inputModeHint="numeric" value="a-01" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.inputMode).toBe("numeric");
    expect(input.value).toBe("a-01");
  });

  it("revalidates when the input pattern changes", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-input name="code" inputPattern={String.raw`\d+`} value="abc" />
      </form>,
    );
    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");

    expect(form.checkValidity()).toBe(false);

    host.inputPattern = String.raw`[a-z]+`;
    await waitForChanges();

    expect(form.checkValidity()).toBe(true);
  });

  it("renders url inputs with keyboard hints", async () => {
    const { root } = await render(<qui-input inputType="url" keyboardHint="go" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.type).toBe("url");
    expect(input).toHaveAttribute("enterkeyhint", "go");
  });

  it("clears the keyboard hint when reset", async () => {
    const { root, setProps, waitForChanges } = await render(<qui-input keyboardHint="go" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    await setProps({ keyboardHint: "" });
    await waitForChanges();

    expect(input.hasAttribute("enterkeyhint")).toBe(false);
  });

  it("turns off spellcheck", async () => {
    const { root } = await render(<qui-input noSpellcheck />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.spellcheck).toBe(false);
  });

  it("keeps the text when an app shows a password", async () => {
    const { root, setProps } = await render(<qui-input inputType="password" />);
    const input = queryControl<HTMLInputElement>(resolveHost(root, "qui-input"), "input");
    typeInto(input, "secret");

    await setProps({ inputType: "text" });
    expect(input.type).toBe("text");
    expect(input.value).toBe("secret");

    await setProps({ inputType: "password" });
    expect(input.type).toBe("password");
    expect(input.value).toBe("secret");
  });

  it("does not reserve affix padding when the slots are empty", async () => {
    const { root, waitForChanges } = await render(<qui-input />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    await waitForShadowStyles(host);
    await waitForChanges();
    await nextFrame();

    const prefix = queryControl<HTMLSpanElement>(host, "[part=prefix]");
    const suffix = queryControl<HTMLSpanElement>(host, "[part=suffix]");
    expect(getComputedStyle(prefix).paddingInlineStart).toBe("0px");
    expect(getComputedStyle(suffix).paddingInlineEnd).toBe("0px");
  });

  it("pads filled affixes", async () => {
    const { root, waitForChanges } = await render(
      <qui-input>
        <span slot="prefix">$</span>
        <span slot="suffix">.00</span>
      </qui-input>,
    );
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    await waitForShadowStyles(host);
    await waitForChanges();
    await nextFrame();

    const prefix = queryControl<HTMLSpanElement>(host, "[part=prefix]");
    const suffix = queryControl<HTMLSpanElement>(host, "[part=suffix]");
    expect(getComputedStyle(prefix).paddingInlineStart).toBe("12px");
    expect(getComputedStyle(suffix).paddingInlineEnd).toBe("12px");
  });

  it("focuses the internal native input", async () => {
    const { root, waitForChanges } = await render(<qui-input />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    await host.focusControl();
    await waitForChanges();

    expectFocusedDeep(input);
  });
});

describe("qui-input render scoping", () => {
  it("updates a controlled value without re-rendering the root", async () => {
    const { root, spies, setProps } = await render(<qui-input value="first" />, {
      spyOn: {
        components: {
          "qui-input": { lifecycle: ["render"] },
        },
      },
    });
    const input = queryControl<HTMLInputElement>(
      resolveHost<HTMLQuiInputElement>(root, "qui-input"),
      "input",
    );
    const renders = (): number => spies?.lifecycle.render?.mock.calls.length ?? 0;
    const baseline = renders();

    await setProps({ value: "second" });

    expect(renders()).toBe(baseline);
    expect(input.value).toBe("second");
  });
});

describe("qui-input field colors", () => {
  it("applies field color custom properties", async () => {
    const { root, waitForChanges } = await render(<qui-input placeholder="Email" />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const control = queryPartIn(host, "control");
    const input = queryControl<HTMLInputElement>(host, "input");
    control.style.setProperty("transition", "none", "important");

    host.style.setProperty("--qui-field-container-color", "rgb(1, 2, 3)");
    host.style.setProperty("--qui-field-outline-color", "rgb(4, 5, 6)");
    host.style.setProperty("--qui-field-outline-hover-color", "rgb(4, 5, 6)");
    host.style.setProperty("--qui-field-text-color", "rgb(7, 8, 9)");
    host.style.setProperty("--qui-field-placeholder-color", "rgb(10, 11, 12)");
    host.style.setProperty("--qui-field-error-color", "rgb(13, 14, 15)");

    expect(getComputedStyle(control).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(control).borderTopColor).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(input).color).toBe("rgb(7, 8, 9)");
    expect(getComputedStyle(input, "::placeholder").color).toBe("rgb(10, 11, 12)");

    host.style.setProperty("--qui-field-outline-hover-color", "rgb(13, 14, 15)");
    host.invalid = true;
    await waitForChanges();
    expect(getComputedStyle(control).borderTopColor).toBe("rgb(13, 14, 15)");
  });
});

describe("qui-input form integration", () => {
  it("reflects its form name and submits through FormData", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-input name="email" />
      </form>,
    );
    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    typeInto(input, "test@example.com");
    await waitForChanges();

    expect(host.getAttribute("name")).toBe("email");
    expect(new FormData(form).get("email")).toBe("test@example.com");

    host.name = "backupEmail";
    await waitForChanges();

    expect(host.getAttribute("name")).toBe("backupEmail");
    expect(new FormData(form).get("backupEmail")).toBe("test@example.com");
  });

  it("restores form state", async () => {
    const { root, waitForChanges } = await render(<qui-input />);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");
    const restore = Reflect.get(host, "formStateRestoreCallback") as (state: string) => void;

    restore.call(host, JSON.stringify(["restored"]));
    await waitForChanges();
    expect(input.value).toBe("restored");

    restore.call(host, JSON.stringify([""]));
    await waitForChanges();
    expect(input.value).toBe("");
  });

  it("focuses the native input when required by a wrapping qui-field", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-field required>
          <qui-input name="email" />
        </qui-field>
      </form>,
    );
    await waitForChanges();

    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(host.matches(":invalid")).toBe(true);
    expect(form.reportValidity()).toBe(false);
    expectFocusedDeep(input);
  });

  it("exposes required on the native input and uses its validation message", async () => {
    const { root, waitForChanges } = await render(<qui-input required />);
    await waitForChanges();
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");
    const input = queryControl<HTMLInputElement>(host, "input");

    expect(input.required).toBe(true);
    expect(host.matches(":invalid")).toBe(true);
    expect(input.validationMessage).not.toBe("");

    typeInto(input, "a");
    await waitForChanges();
    expect(host.matches(":invalid")).toBe(false);
  });

  it("does not report a read-only required input as missing", async () => {
    const { root, waitForChanges } = await render(<qui-input required readOnly />);
    await waitForChanges();
    const host = resolveHost<HTMLQuiInputElement>(root, "qui-input");

    expect(host.matches(":invalid")).toBe(false);
  });
});

describe("qui-input selection", () => {
  it("highlights text in the accent of its theme, as the page does", async () => {
    const { root } = await render(
      <div>
        <p>Text</p>
        <qui-input />
        <div class="qui-theme" style={{ "--qui-seed": "#b4481e" }}>
          <qui-input id="themed" />
        </div>
      </div>,
    );
    const inputIn = (selector: string): Element =>
      queryControl<HTMLInputElement>(resolveHost(root, selector), "input");
    const page = highlight(queryHost(root, "p"));

    expect(page).not.toMatch(/^(transparent|rgba\(0, 0, 0, 0\))$/);
    expect(highlight(inputIn("qui-input"))).toBe(page);
    expect(highlight(inputIn("#themed"))).not.toBe(page);
  });
});
