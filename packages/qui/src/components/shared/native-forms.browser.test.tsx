import type { VNode } from "@stencil/core";

import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import { queryHost, resolveForm } from "../../../tests/test-utils/component";

function nativeInput(host: HTMLElement): HTMLInputElement {
  const input = host.shadowRoot?.querySelector("input");
  if (input == null) {
    throw new Error("Expected a native input.");
  }
  return input;
}

async function setup(content: VNode | VNode[]) {
  const { root, waitForChanges } = await render(<form>{content}</form>);
  const form = resolveForm(root);
  const submits: Event[] = [];
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submits.push(event);
  });
  return { form, submits, waitForChanges };
}

const settle = async (): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, 50);
  });
};

async function pressEnter(form: HTMLElement, tag: string): Promise<void> {
  nativeInput(queryHost(form, tag)).focus();
  await userEvent.keyboard("{Enter}");
  await settle();
}

describe("submitting with Enter", () => {
  it.each([
    "qui-input",
    "qui-number-input",
    "qui-date-picker",
    "qui-time-picker",
    "qui-otp-input",
    "qui-combobox",
    "qui-checkbox",
    "qui-switch",
  ])("submits once from %s through the submit button", async (tag) => {
    const { form, submits } = await setup([
      h(tag, { name: "a" }),
      <qui-input name="b" />,
      <qui-button type="submit">Save</qui-button>,
    ]);
    let clicks = 0;
    queryHost(form, "qui-button").addEventListener("click", () => {
      clicks += 1;
    });
    await pressEnter(form, tag);

    expect(submits).toHaveLength(1);
    expect(clicks).toBe(1);
  });

  it("uses a native submit button", async () => {
    const { form, submits } = await setup([
      <qui-input />,
      <qui-input />,
      <button type="submit">Save</button>,
    ]);
    await pressEnter(form, "qui-input");

    expect(submits).toHaveLength(1);
  });

  it("submits once from an input inside another input", async () => {
    const { form, submits } = await setup([
      <qui-input name="outer">
        <qui-number-input slot="suffix" name="inner" />
      </qui-input>,
      <qui-button type="submit">Save</qui-button>,
    ]);
    await pressEnter(form, "qui-number-input");

    expect(submits).toHaveLength(1);
  });

  it("does nothing while the submit button is disabled", async () => {
    const { form, submits } = await setup([
      <qui-input />,
      <qui-button type="submit" disabled>
        Save
      </qui-button>,
    ]);
    await pressEnter(form, "qui-input");

    expect(submits).toHaveLength(0);
  });

  it("needs a single field without a submit button", async () => {
    const one = await setup(<qui-input />);
    await pressEnter(one.form, "qui-input");
    const two = await setup([<qui-input />, <qui-input />, <qui-button>Help</qui-button>]);
    await pressEnter(two.form, "qui-input");

    expect(one.submits).toHaveLength(1);
    expect(two.submits).toHaveLength(0);
  });

  it("lets the app cancel it on keydown", async () => {
    const { form, submits } = await setup([
      <qui-input />,
      <qui-button type="submit">Save</qui-button>,
    ]);
    form.addEventListener("keydown", (event) => {
      event.preventDefault();
    });
    await pressEnter(form, "qui-input");

    expect(submits).toHaveLength(0);
  });

  it("picks an option instead of submitting", async () => {
    const { form, submits } = await setup([
      <qui-combobox items={[{ value: "a", label: "Apple", disabled: false }]} name="fruit" />,
      <qui-button type="submit">Save</qui-button>,
    ]);
    nativeInput(queryHost(form, "qui-combobox")).focus();
    await userEvent.keyboard("App{ArrowDown}{Enter}");
    await settle();

    expect(new FormData(form).get("fruit")).toBe("a");
    expect(submits).toHaveLength(0);
  });
});

describe("submit button", () => {
  it("lets a handler on the page cancel a real click", async () => {
    const { form, submits } = await setup(<qui-button type="submit">Save</qui-button>);
    form.addEventListener("click", (event) => {
      event.preventDefault();
    });
    await userEvent.click(queryHost(form, "qui-button"));
    await settle();

    expect(submits).toHaveLength(0);
  });

  it("follows a disabled fieldset", async () => {
    const { form, waitForChanges } = await setup(
      <fieldset disabled>
        <qui-button type="submit">Save</qui-button>
      </fieldset>,
    );
    const button = queryHost(form, "qui-button").shadowRoot?.querySelector("button");
    expect(button?.disabled).toBe(true);

    queryHost<HTMLFieldSetElement>(form, "fieldset").disabled = false;
    await waitForChanges();
    expect(button?.disabled).toBe(false);
  });
});

describe("name", () => {
  it.each(["qui-input", "qui-textarea", "qui-radio-group", "qui-checkbox", "qui-select"])(
    "submits a %s under its new name",
    async (tag) => {
      const isCheckbox = tag === "qui-checkbox";
      const { form, waitForChanges } = await setup(
        h(tag, { name: "old", value: "a", ...(isCheckbox ? { checked: true } : {}) }),
      );
      queryHost<HTMLElement & { name: string }>(form, tag).name = "new";
      await waitForChanges();

      expect([...new FormData(form)]).toEqual([["new", "a"]]);
    },
  );
});

describe("disabled", () => {
  it.each([
    "qui-input",
    "qui-textarea",
    "qui-checkbox",
    "qui-select",
    "qui-radio-group",
    "qui-button",
  ])("enables a %s that has the attribute in HTML", async (tag) => {
    const { form, waitForChanges } = await setup([]);
    form.innerHTML = `<${tag} disabled></${tag}>`;
    const host = queryHost<HTMLElement & { disabled: boolean }>(form, tag);
    await waitForChanges();
    expect(host.matches(":disabled")).toBe(true);

    host.disabled = false;
    await waitForChanges();
    expect(host.matches(":disabled")).toBe(false);
    expect(host.shadowRoot?.querySelector(":disabled")).toBeNull();
  });
});

describe("valuechange", () => {
  it.each([
    ["en-US", "1234.05{Backspace}{Backspace}", "1,234."],
    ["vi-VN", "1234,05{Backspace}{Backspace}", "1.234,"],
    ["vi-VN", "12345", "12.345"],
  ])("keeps a %s number intact when its value goes back in", async (locale, keys, shown) => {
    const { root } = await render(<qui-number-input numberLocale={locale} />);
    const host = root as HTMLQuiNumberInputElement;
    host.addEventListener("valuechange", (event) => {
      host.value = event.detail.value;
    });
    const input = nativeInput(host);
    input.focus();
    await userEvent.keyboard(keys);

    expect(input.value).toBe(shown);
    expect(await host.getValue()).toBe(shown.replaceAll(/\D/gu, ""));
  });

  it("keeps an unfinished date when its empty value goes back in", async () => {
    const { root } = await render(<qui-date-picker dateLocale="vi-VN" value="2026-03-04" />);
    const host = root as HTMLQuiDatePickerElement;
    host.addEventListener("valuechange", (event) => {
      host.value = event.detail.value;
    });
    const input = nativeInput(host);
    input.focus();
    input.setSelectionRange(10, 10);
    await userEvent.keyboard("{Backspace}");
    expect(input.value).toBe("04/03/202");
    expect(await host.getValue()).toBe("");

    await userEvent.keyboard("7");
    expect(host.value).toBe("2027-03-04");
  });

  it("clears the text when the app sets an empty value", async () => {
    const { root, waitForChanges } = await render(<qui-number-input value={5} />);
    const host = root as HTMLQuiNumberInputElement;
    host.value = "";
    await waitForChanges();

    expect(nativeInput(host).value).toBe("");
  });
});

describe("events", () => {
  it("keeps openchange of a select away from its dialog", async () => {
    const { root } = await render(
      <qui-dialog defaultOpen accessibleLabel="Edit">
        <qui-select items={[{ value: "a", label: "A", disabled: false }]} />
      </qui-dialog>,
    );
    const heard: EventTarget[] = [];
    for (const element of [root, queryHost(root, "qui-select")]) {
      element.addEventListener("openchange", ({ currentTarget }) => {
        heard.push(currentTarget as EventTarget);
      });
    }
    queryHost(root, "qui-select").shadowRoot?.querySelector("button")?.click();
    await settle();

    expect(heard).toEqual([queryHost(root, "qui-select")]);
  });
});
