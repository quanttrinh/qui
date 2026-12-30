import { describe, expect, h, it, render } from "@stencil/vitest";
import { onTestFinished, vi } from "vitest";

import { expectAriaElements } from "../../../tests/test-utils/aria";
import {
  queryControl,
  queryPartIn,
  resolveForm,
  resolveHost,
} from "../../../tests/test-utils/component";
import { nextFrame, waitForShadowStyles } from "../../../tests/test-utils/dom-ready";
import { expectFocusedDeep, typeInto } from "../../../tests/test-utils/interactions";
import { deepQuery, queryInside } from "../../../tests/test-utils/shadow";

const pixels = (value: string): number => Number(value.replace(/px$/u, ""));

function queryCounter(root: HTMLElement): HTMLElement | null {
  return queryInside<HTMLElement>(
    resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
    "[part=counter]",
  );
}

describe("qui-textarea", () => {
  it("emits the current value on input", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(<qui-textarea />);
    const spy = spyOnEvent("valuechange");
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );

    typeInto(textarea, "first line\nsecond line");
    await waitForChanges();

    expect(textarea.value).toBe("first line\nsecond line");
    expect(spy).toHaveReceivedEventDetail({ value: "first line\nsecond line" });
  });

  it("returns the live value for uncontrolled edits", async () => {
    const { root, waitForChanges } = await render(<qui-textarea />);
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");

    typeInto(textarea, "hello");
    await waitForChanges();

    await expect(host.getValue()).resolves.toBe("hello");
  });

  it("syncs defaultValue and controlled values", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-textarea defaultValue="initial" />,
    );
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );

    await waitForChanges();
    expect(textarea.value).toBe("initial");

    await setProps({ value: "controlled" });
    await waitForChanges();
    expect(textarea.value).toBe("controlled");
  });

  it("shows a character counter", async () => {
    const { root, waitForChanges } = await render(
      <qui-textarea value="abc" maxLength={5} showCount />,
    );
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );
    const counter = queryCounter(root);

    await waitForChanges();
    expect(textarea.maxLength).toBe(5);
    expect(counter?.textContent).toBe("3/5");
    expect(counter?.getAttribute("part")).toBe("counter");
    expect(Reflect.get(textarea, "ariaDescribedByElements")).toEqual([counter]);

    typeInto(textarea, "abcd");
    await waitForChanges();
    expect(counter?.textContent).toBe("4/5");
  });

  it("updates the counter for controlled value changes", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-textarea value="abc" maxLength={5} showCount />,
    );
    const counter = queryCounter(root);

    await waitForChanges();
    await setProps({ value: "ab" });
    await waitForChanges();
    expect(counter?.textContent).toBe("2/5");
  });

  it("forwards minLength and maxLength attributes", async () => {
    const { root, waitForChanges } = await render(<qui-textarea minLength={3} maxLength={5} />);
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );

    await waitForChanges();
    expect(textarea.minLength).toBe(3);
    expect(textarea.maxLength).toBe(5);
  });

  it("merges the counter and helper text into ariaDescribedByElements", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="bio">
        <qui-field-label>Bio</qui-field-label>
        <qui-textarea showCount maxLength={10} />
        <qui-field-helper-text>Keep it short.</qui-field-helper-text>
      </qui-field>,
    );
    await waitForChanges();
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );
    const counter = queryCounter(root);
    const helperHost = deepQuery<HTMLElement>(root, "qui-field-helper-text");
    if (helperHost === null || counter === null) {
      throw new TypeError("Expected the counter and helper text");
    }

    expect(Reflect.get(textarea, "ariaDescribedByElements")).toEqual([helperHost, counter]);
  });

  it("clears counter ARIA when the counter is removed", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-textarea value="abc" maxLength={10} showCount />,
    );
    await waitForChanges();
    const textarea = queryPartIn<HTMLTextAreaElement>(root, "textarea");
    const counter = queryCounter(root);

    expect(Reflect.get(textarea, "ariaDescribedByElements")).toEqual([counter]);

    // Stencil logs a render error instead of throwing it.
    const errors = vi.spyOn(console, "error");
    onTestFinished(() => {
      errors.mockRestore();
    });
    await setProps({ showCount: false });
    await waitForChanges();
    expect(Reflect.get(textarea, "ariaDescribedByElements")).toEqual([]);

    await setProps({ showCount: true });
    await waitForChanges();
    expect(Reflect.get(textarea, "ariaDescribedByElements")).toEqual([queryCounter(root)]);
    expect(errors).not.toHaveBeenCalled();
  });

  it("omits the counter by default", async () => {
    const { root } = await render(<qui-textarea />);

    expect(queryCounter(root)).toBeNull();
  });

  it("shows a plain character count without maxLength", async () => {
    const { root, waitForChanges } = await render(<qui-textarea value="abc" showCount />);
    const counter = queryCounter(root);

    await waitForChanges();
    expect(counter?.textContent).toBe("3");
  });

  it("inherits field state and ARIA", async () => {
    const { root } = await render(
      <qui-field id="bio" required invalid>
        <qui-field-label>Bio</qui-field-label>
        <qui-textarea />
      </qui-field>,
    );
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );
    const labelHost = deepQuery<HTMLElement>(root, "qui-field-label");
    if (labelHost === null) {
      throw new TypeError("Expected a field label");
    }

    expectAriaElements(textarea, { ariaLabelledByElements: [labelHost] });
    expect(textarea.getAttribute("aria-invalid")).toBe("true");
    expect(textarea.required).toBe(true);
  });

  it("inherits disabled and read-only state", async () => {
    const { root } = await render(
      <qui-field disabled readOnly>
        <qui-textarea />
      </qui-field>,
    );
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );

    expect(textarea.disabled).toBe(true);
    expect(textarea.readOnly).toBe(true);
  });
});

describe("qui-textarea form integration", () => {
  it("focuses the native textarea when required by a wrapping qui-field", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-field required>
          <qui-textarea name="notes" />
        </qui-field>
      </form>,
    );
    await waitForChanges();

    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");

    expect(host.matches(":invalid")).toBe(true);
    expect(form.reportValidity()).toBe(false);
    expectFocusedDeep(textarea);
  });
});

describe("qui-textarea forms and sizing", () => {
  it("exposes the resize mode", async () => {
    const { root } = await render(<qui-textarea resize="auto" />);
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );

    expect(textarea.dataset.resize).toBe("auto");
    expect(textarea.getAttribute("rows")).toBe("4");
  });

  it("maps resize modes to the native resize style", async () => {
    const { root, setProps, waitForChanges } = await render(<qui-textarea resize="none" />);
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    await waitForShadowStyles(host);
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");

    expect(getComputedStyle(textarea).resize).toBe("none");

    await setProps({ resize: "vertical" });
    await waitForChanges();
    expect(getComputedStyle(textarea).resize).toBe("vertical");
  });

  it("grows a resize=auto textarea with its content", async () => {
    const { root, waitForChanges } = await render(<qui-textarea resize="auto" rows={2} />);
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    await waitForShadowStyles(host);
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");

    await nextFrame();
    await waitForChanges();
    const initialHeight = textarea.getBoundingClientRect().height;

    typeInto(
      textarea,
      Array.from({ length: 8 }, (_value, position) => `line ${position}`).join("\n"),
    );
    await waitForChanges();
    await nextFrame();
    await waitForChanges();

    expect(textarea.getBoundingClientRect().height).toBeGreaterThan(initialHeight);
    expect(textarea.scrollHeight).toBeLessThanOrEqual(textarea.clientHeight);
  });

  it("caps auto-growth at maxRows and scrolls", async () => {
    const { root, waitForChanges } = await render(
      <qui-textarea resize="auto" rows={2} maxRows={3} />,
    );
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    await waitForShadowStyles(host);
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");

    typeInto(
      textarea,
      Array.from({ length: 20 }, (_value, position) => `line ${position}`).join("\n"),
    );
    await waitForChanges();
    await nextFrame();
    await waitForChanges();

    const computed = getComputedStyle(textarea);
    const chrome =
      pixels(computed.paddingTop) +
      pixels(computed.paddingBottom) +
      pixels(computed.borderTopWidth) +
      pixels(computed.borderBottomWidth);
    const maxHeight = pixels(computed.lineHeight) * 3 + chrome;
    expect(textarea.getBoundingClientRect().height).toBeCloseTo(maxHeight, 0);
    expect(textarea.scrollHeight).toBeGreaterThan(textarea.clientHeight);
  });
});

describe("qui-textarea form state", () => {
  it("submits and clears its form value when disabled", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-textarea name="bio" defaultValue="initial" />
      </form>,
    );
    await waitForChanges();
    const form = root instanceof HTMLFormElement ? root : root.querySelector("form");
    if (!(form instanceof HTMLFormElement)) {
      throw new TypeError("Expected a form");
    }
    expect(new FormData(form).get("bio")).toBe("initial");

    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    host.disabled = true;
    await waitForChanges();
    expect(new FormData(form).get("bio")).toBeNull();

    host.disabled = false;
    await waitForChanges();
    expect(new FormData(form).get("bio")).toBe("initial");
  });

  it("resets edited form values", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-textarea name="bio" defaultValue="initial" />
      </form>,
    );
    await waitForChanges();
    const form = root instanceof HTMLFormElement ? root : root.querySelector("form");
    if (!(form instanceof HTMLFormElement)) {
      throw new TypeError("Expected a form");
    }
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );
    typeInto(textarea, "edited");
    await waitForChanges();
    expect(new FormData(form).get("bio")).toBe("edited");

    form.reset();
    await waitForChanges();
    expect(textarea.value).toBe("initial");
    expect(new FormData(form).get("bio")).toBe("initial");
  });

  it("restores form state", async () => {
    const { root, waitForChanges } = await render(<qui-textarea defaultValue="initial" />);
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    const restore = Reflect.get(host, "formStateRestoreCallback") as (state: string) => void;

    restore.call(host, JSON.stringify(["restored"]));
    await waitForChanges();
    expect(textarea.value).toBe("restored");
  });

  it("participates in form validation", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-textarea name="bio" required />
      </form>,
    );
    await waitForChanges();
    const form = root instanceof HTMLFormElement ? root : root.querySelector("form");
    if (!(form instanceof HTMLFormElement)) {
      throw new TypeError("Expected a form");
    }
    expect(form.checkValidity()).toBe(false);

    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );
    typeInto(textarea, "hello");
    await waitForChanges();
    expect(form.checkValidity()).toBe(true);
  });

  it("keeps rows as the minimum when maxRows is smaller", async () => {
    const { root, waitForChanges } = await render(
      <qui-textarea resize="auto" rows={4} maxRows={2} />,
    );
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    await waitForShadowStyles(host);
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");

    await nextFrame();
    await waitForChanges();
    const computed = getComputedStyle(textarea);
    const lineHeight = pixels(computed.lineHeight);
    const chrome =
      pixels(computed.paddingTop) +
      pixels(computed.paddingBottom) +
      pixels(computed.borderTopWidth) +
      pixels(computed.borderBottomWidth);

    expect(textarea.getBoundingClientRect().height).toBeCloseTo(lineHeight * 4 + chrome, 0);
  });

  it("ignores a dragged height in auto mode and stops growing when leaving it", async () => {
    const value = Array.from({ length: 8 }, (_value, position) => `line ${position}`).join("\n");
    const { root, setProps, waitForChanges } = await render(
      <qui-textarea resize="vertical" rows={2} value={value} />,
    );
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    await waitForShadowStyles(host);
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");
    const fixedHeight = textarea.getBoundingClientRect().height;

    // Browsers write the dragged size as an inline height.
    textarea.style.height = "40px";
    await setProps({ resize: "auto" });
    await waitForChanges();
    expect(textarea.getBoundingClientRect().height).toBeGreaterThan(fixedHeight);
    expect(textarea.scrollHeight).toBeLessThanOrEqual(textarea.clientHeight);

    textarea.style.height = "";
    await setProps({ resize: "vertical" });
    await waitForChanges();
    expect(textarea.getBoundingClientRect().height).toBeCloseTo(fixedHeight, 0);
  });

  it("removes the growth limit when maxRows is cleared", async () => {
    const value = Array.from({ length: 8 }, (_value, position) => `line ${position}`).join("\n");
    const { root, setProps, waitForChanges } = await render(
      <qui-textarea resize="auto" rows={2} maxRows={3} value={value} />,
    );
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    await waitForShadowStyles(host);
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");
    expect(textarea.scrollHeight).toBeGreaterThan(textarea.clientHeight);

    await setProps({ maxRows: undefined });
    await waitForChanges();
    expect(textarea.scrollHeight).toBeLessThanOrEqual(textarea.clientHeight);
  });

  it("focuses the internal native textarea", async () => {
    const { root, waitForChanges } = await render(<qui-textarea />);
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");

    await host.focusControl();
    await waitForChanges();

    expectFocusedDeep(textarea);
  });
});

describe("qui-textarea render scoping", () => {
  it("updates a controlled value without re-rendering when the counter is off", async () => {
    const { root, spies, setProps } = await render(<qui-textarea value="first" />, {
      spyOn: {
        components: {
          "qui-textarea": { lifecycle: ["render"] },
        },
      },
    });
    const textarea = queryControl<HTMLTextAreaElement>(
      resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea"),
      "textarea",
    );
    const renders = (): number => spies?.lifecycle.render?.mock.calls.length ?? 0;
    const baseline = renders();

    await setProps({ value: "second" });

    expect(renders()).toBe(baseline);
    expect(textarea.value).toBe("second");
  });
});

describe("qui-textarea field colors", () => {
  it("applies field color custom properties", async () => {
    const { root } = await render(<qui-textarea placeholder="Bio" />);
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");
    const control = queryPartIn(host, "control");
    const textarea = queryControl<HTMLTextAreaElement>(host, "textarea");
    control.style.setProperty("transition", "none", "important");

    host.style.setProperty("--qui-field-container-color", "rgb(1, 2, 3)");
    host.style.setProperty("--qui-field-outline-color", "rgb(4, 5, 6)");
    host.style.setProperty("--qui-field-outline-hover-color", "rgb(4, 5, 6)");
    host.style.setProperty("--qui-field-text-color", "rgb(7, 8, 9)");
    host.style.setProperty("--qui-field-placeholder-color", "rgb(10, 11, 12)");

    expect(getComputedStyle(control).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(control).borderTopColor).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(textarea).color).toBe("rgb(7, 8, 9)");
    expect(getComputedStyle(textarea, "::placeholder").color).toBe("rgb(10, 11, 12)");
  });
});

describe("qui-textarea attribute reflection", () => {
  it("reflects a changed name to the host attribute", async () => {
    const { root, setProps } = await render(<qui-textarea />);
    const host = resolveHost<HTMLQuiTextareaElement>(root, "qui-textarea");

    await setProps({ name: "bio" });

    expect(host.getAttribute("name")).toBe("bio");
  });
});
