import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import { expectAriaElements } from "../../../tests/test-utils/aria";
import { queryHost, queryPartIn } from "../../../tests/test-utils/component";
import { waitForShadowStyles } from "../../../tests/test-utils/dom-ready";
import { expectFocusedDeep } from "../../../tests/test-utils/interactions";
import { isDeepActiveElement, shadowOf } from "../../../tests/test-utils/shadow";

function queryParts(root: HTMLElement): {
  labelHost: HTMLElement;
  helperHost: HTMLElement;
  errorHost: HTMLElement;
  label: HTMLLabelElement;
  input: HTMLInputElement;
} {
  const labelHost = queryHost(root, "qui-field-label");
  return {
    labelHost,
    helperHost: queryHost(root, "qui-field-helper-text"),
    errorHost: queryHost(root, "qui-field-error-text"),
    label: queryPartIn<HTMLLabelElement>(labelHost, "label"),
    input: queryPartIn<HTMLInputElement>(queryHost(root, "qui-input"), "input"),
  };
}

describe("qui-field", () => {
  it("wires ARIA across label, helper text, and error text", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="email" required invalid>
        <qui-field-label>Email</qui-field-label>
        <qui-input />
        <qui-field-helper-text>Helper</qui-field-helper-text>
        <qui-field-error-text>Error</qui-field-error-text>
      </qui-field>,
    );

    await waitForChanges();

    const { labelHost, helperHost, errorHost, input } = queryParts(root);

    expect(shadowOf(labelHost)).toBeInstanceOf(ShadowRoot);
    expect(shadowOf(helperHost)).toBeInstanceOf(ShadowRoot);
    expect(shadowOf(errorHost)).toBeInstanceOf(ShadowRoot);

    expect(input.required).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expectAriaElements(input, {
      ariaLabelledByElements: [labelHost],
      ariaDescribedByElements: [helperHost],
      ariaErrorMessageElements: [errorHost],
    });
  });

  it("leaves author ids alone", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="account">
        <qui-field-label id="account-label">Account</qui-field-label>
        <qui-input id="account-input" />
      </qui-field>,
    );
    await waitForChanges();

    expect(root.id).toBe("account");
    expect(queryHost(root, "qui-field-label").id).toBe("account-label");
    expect(queryHost(root, "qui-input").id).toBe("account-input");
  });

  it("keeps host layout minimal and styles the inner root", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="email" disabled>
        <qui-field-label>Email</qui-field-label>
        <qui-input />
      </qui-field>,
    );
    await waitForChanges();
    await waitForShadowStyles(root);
    const visualRoot = queryPartIn(root, "root");

    expect(getComputedStyle(root).display).toBe("block");
    expect(visualRoot).toHaveAttribute("data-disabled");
    expect(getComputedStyle(visualRoot).display).toBe("flex");
    expect(getComputedStyle(visualRoot).flexDirection).toBe("column");
    expect(getComputedStyle(visualRoot).cursor).toBe("not-allowed");
  });

  it("activates a checkbox when the label is clicked", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="terms">
        <qui-field-label>Accept terms</qui-field-label>
        <qui-checkbox />
      </qui-field>,
    );

    await waitForChanges();

    const label = queryPartIn<HTMLLabelElement>(queryHost(root, "qui-field-label"), "label");
    const input = queryPartIn<HTMLInputElement>(queryHost(root, "qui-checkbox"), "input");

    expect(input.checked).toBe(false);
    label.click();
    await waitForChanges();
    expect(input.checked).toBe(true);
  });

  it("activates a switch when the label is clicked", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="updates">
        <qui-field-label>Updates</qui-field-label>
        <qui-switch />
      </qui-field>,
    );

    await waitForChanges();

    const label = queryPartIn<HTMLLabelElement>(queryHost(root, "qui-field-label"), "label");
    const input = queryPartIn<HTMLInputElement>(queryHost(root, "qui-switch"), "input");

    expect(input.checked).toBe(false);
    label.click();
    await waitForChanges();
    expect(input.checked).toBe(true);
  });

  it("does not open select or combobox from a label click", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="choice">
        <qui-field-label>Choice</qui-field-label>
        <qui-select>
          <qui-option value="a">A</qui-option>
        </qui-select>
        <qui-combobox openOn="click">
          <qui-option value="b">B</qui-option>
        </qui-combobox>
      </qui-field>,
    );

    await waitForChanges();
    const label = queryPartIn<HTMLLabelElement>(queryHost(root, "qui-field-label"), "label");
    const selectTrigger = queryPartIn<HTMLButtonElement>(queryHost(root, "qui-select"), "trigger");
    const comboInput = queryPartIn<HTMLInputElement>(queryHost(root, "qui-combobox"), "input");

    label.click();
    await waitForChanges();

    expect(selectTrigger).toHaveAttribute("aria-expanded", "false");
    expect(comboInput).toHaveAttribute("aria-expanded", "false");
  });
});

describe("qui-field label behavior", () => {
  it("focuses the internal control when the label is clicked", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="email">
        <qui-field-label>Email</qui-field-label>
        <qui-input />
      </qui-field>,
    );

    await waitForChanges();

    const labelHost = queryHost(root, "qui-field-label");
    const label = queryPartIn<HTMLLabelElement>(labelHost, "label");
    const input = queryPartIn<HTMLInputElement>(queryHost(root, "qui-input"), "input");

    input.blur();
    label.click();

    expectFocusedDeep(input);
  });

  it("does not activate or focus a disabled control from its label", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="disabled" disabled>
        <qui-field-label>Disabled</qui-field-label>
        <qui-checkbox />
      </qui-field>,
    );

    await waitForChanges();

    const label = queryPartIn<HTMLLabelElement>(queryHost(root, "qui-field-label"), "label");
    const input = queryPartIn<HTMLInputElement>(queryHost(root, "qui-checkbox"), "input");
    input.blur();
    label.click();
    await waitForChanges();

    expect(input.checked).toBe(false);
    expect(isDeepActiveElement(input)).toBe(false);
  });

  it("focuses a read-only control from its label", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="readonly" readOnly>
        <qui-field-label>Read only</qui-field-label>
        <qui-input />
      </qui-field>,
    );

    await waitForChanges();

    const label = queryPartIn<HTMLLabelElement>(queryHost(root, "qui-field-label"), "label");
    const input = queryPartIn<HTMLInputElement>(queryHost(root, "qui-input"), "input");
    input.blur();
    label.click();

    expectFocusedDeep(input);
  });

  it("does not focus the control when an interactive label descendant is clicked", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="interactive-label">
        <qui-field-label>
          Email
          <button type="button">Help</button>
        </qui-field-label>
        <qui-input />
      </qui-field>,
    );

    await waitForChanges();

    const labelHost = queryHost(root, "qui-field-label");
    const input = queryPartIn<HTMLInputElement>(queryHost(root, "qui-input"), "input");
    const button = queryHost<HTMLButtonElement>(labelHost, "button");
    input.blur();
    button.click();

    expect(isDeepActiveElement(input)).toBe(false);
  });

  it("does not let host part attributes break context lifecycles", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="field" required>
        <qui-field-label>
          Label
          <qui-field-required-indicator />
        </qui-field-label>
        <qui-input />
        <qui-field-helper-text>Helper</qui-field-helper-text>
        <qui-field-error-text>Error</qui-field-error-text>
      </qui-field>,
    );

    await waitForChanges();

    const helperHost = queryHost(root, "qui-field-helper-text");
    const errorHost = queryHost(root, "qui-field-error-text");
    const indicatorHost = queryHost(root, "qui-field-required-indicator");

    expect(helperHost).toHaveAttribute("part", "helper-text");
    expect(errorHost).toHaveAttribute("part", "error-text");
    expect(indicatorHost).toHaveAttribute("data-required");
    expect(indicatorHost).toHaveAttribute("part", "required-indicator");
    expect(shadowOf(indicatorHost)).toBeInstanceOf(ShadowRoot);
    for (const host of [helperHost, errorHost, indicatorHost]) {
      const shadow = shadowOf(host);
      expect(shadow.querySelector("link[data-qui-styles]")).toBeNull();
      expect(shadow.adoptedStyleSheets).toHaveLength(0);
    }
  });

  it("links the shared stylesheet into styled part shadow roots", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="field">
        <qui-field-label>Label</qui-field-label>
        <qui-input />
        <qui-field-helper-text>Helper</qui-field-helper-text>
      </qui-field>,
    );

    await waitForChanges();

    const labelShadow = shadowOf(queryHost(root, "qui-field-label"));
    expect(
      labelShadow.adoptedStyleSheets.length > 0 ||
        labelShadow.querySelector("link[data-qui-styles]") !== null,
    ).toBe(true);
  });

  it("propagates disabled and read-only state to its control", async () => {
    const { root, waitForChanges } = await render(
      <qui-field id="field" disabled readOnly>
        <qui-field-label>Label</qui-field-label>
        <qui-input />
      </qui-field>,
    );

    await waitForChanges();

    const input = queryPartIn<HTMLInputElement>(queryHost(root, "qui-input"), "input");

    expect(input.disabled).toBe(true);
    expect(input.readOnly).toBe(true);
  });
});

describe("qui-field render scoping", () => {
  it("skips the root when only required changes", async () => {
    const { spies, setProps } = await render(
      <qui-field>
        <qui-field-label>Email</qui-field-label>
        <qui-input />
      </qui-field>,
      {
        spyOn: {
          components: {
            "qui-field": { lifecycle: ["render"] },
          },
        },
      },
    );
    const rootRenders = (): number => spies?.lifecycle.render?.mock.calls.length ?? 0;
    const baseline = rootRenders();

    await setProps({ required: true });

    expect(rootRenders()).toBe(baseline);
  });
});

describe("qui-field colors", () => {
  it("applies label, helper, and error text color custom properties", async () => {
    const { root } = await render(
      <qui-field invalid>
        <qui-field-label>Email</qui-field-label>
        <qui-input />
        <qui-field-helper-text>Helper</qui-field-helper-text>
        <qui-field-error-text>Error</qui-field-error-text>
      </qui-field>,
    );
    const { label, helperHost, errorHost } = queryParts(root);

    root.style.setProperty("--qui-field-label-color", "rgb(1, 2, 3)");
    root.style.setProperty("--qui-field-helper-color", "rgb(4, 5, 6)");
    root.style.setProperty("--qui-field-error-text-color", "rgb(7, 8, 9)");

    expect(getComputedStyle(label).color).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(helperHost).color).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(errorHost).color).toBe("rgb(7, 8, 9)");
  });

  it("scopes shared field colors to descendant controls", async () => {
    const { root } = await render(
      <qui-field>
        <qui-field-label>Email</qui-field-label>
        <qui-input />
      </qui-field>,
    );
    const inputHost = queryHost(root, "qui-input");
    const control = queryPartIn(inputHost, "control");
    const input = queryPartIn<HTMLInputElement>(inputHost, "input");
    control.style.setProperty("transition", "none", "important");

    root.style.setProperty("--qui-field-container-color", "rgb(10, 11, 12)");
    root.style.setProperty("--qui-field-text-color", "rgb(13, 14, 15)");

    expect(getComputedStyle(control).backgroundColor).toBe("rgb(10, 11, 12)");
    expect(getComputedStyle(input).color).toBe("rgb(13, 14, 15)");
  });
});

describe("qui-field control edges", () => {
  it("softens and outlines the focused control", async () => {
    const { root } = await render(<qui-input />);
    const control = queryPartIn(root, "control");
    control.style.setProperty("transition", "none", "important");
    await expect.poll(() => getComputedStyle(control).borderTopLeftRadius).toBe("9px");

    queryPartIn<HTMLInputElement>(root, "input").focus();

    expect(getComputedStyle(control).borderTopLeftRadius).toBe("15px");
    expect(getComputedStyle(control).outlineWidth).toBe("2px");
  });

  it("keeps the error color while hovered or focused and makes the edge thicker", async () => {
    const { root } = await render(<qui-input invalid />);
    const control = queryPartIn(root, "control");
    control.style.setProperty("transition", "none", "important");
    root.style.setProperty("--qui-field-error-color", "rgb(1, 2, 3)");
    await expect.poll(() => getComputedStyle(control).outlineWidth).toBe("2px");
    expect(getComputedStyle(control).outlineOffset).toBe("-1px");

    await userEvent.hover(control);
    expect(getComputedStyle(control).borderTopColor).toBe("rgb(1, 2, 3)");

    queryPartIn<HTMLInputElement>(root, "input").focus();

    const computed = getComputedStyle(control);
    expect(computed.outlineColor).toBe("rgb(1, 2, 3)");
    expect(computed.borderTopColor).toBe("rgb(1, 2, 3)");
    expect(computed.outlineOffset).toBe("0px");
    await userEvent.unhover(control);
  });
});
