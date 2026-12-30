import { describe, expect, h, it, render } from "@stencil/vitest";
import { vi } from "vitest";

import type { OptionItem } from "../shared/helpers/option";

import { queryPartIn, resolveForm, resolveHost } from "../../../tests/test-utils/component";
import { expectFocusedDeep, pointerDown, pressKey } from "../../../tests/test-utils/interactions";
import { queryParts } from "../../../tests/test-utils/shadow";

const accounts: OptionItem[] = Array.from({ length: 1000 }, (_entry, index) => ({
  value: `account-${index + 1}`,
  label: `Account ${String(index + 1).padStart(4, "0")}`,
  disabled: false,
}));

describe("qui-select", () => {
  it("opens a virtualized list and selects an option", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-select items={accounts}>
        <span slot="placeholder">Pick an account</span>
      </qui-select>,
    );
    const spy = spyOnEvent("valuechange");
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const trigger = queryPartIn<HTMLButtonElement>(host, "trigger");

    trigger.click();
    await waitForChanges();
    await expect.poll(() => queryParts(root, "option").length).toBeGreaterThan(0);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const renderedOptions = queryParts<HTMLElement>(root, "option");
    expect(renderedOptions.length).toBeGreaterThan(0);
    expect(renderedOptions.length).toBeLessThan(accounts.length);

    const option = renderedOptions.find((candidate) => candidate.dataset.value === "account-2");
    if (option === undefined) {
      throw new Error("Expected the second option to be rendered");
    }
    option.click();
    await waitForChanges();

    expect(spy.lastEvent?.detail).toMatchObject({ value: ["account-2"] });
    expect(queryPartIn(root, "trigger").textContent).toContain("Account 0002");
    await expect(host.getValue()).resolves.toEqual(["account-2"]);
  });

  it("resets the scroll position when the trigger closes the list", async () => {
    const { root, waitForChanges } = await render(<qui-select items={accounts} />);
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const trigger = queryPartIn<HTMLButtonElement>(host, "trigger");
    trigger.click();
    await waitForChanges();
    await expect.poll(() => queryParts(root, "option").length).toBeGreaterThan(0);

    const viewport = queryPartIn(host, "viewport");
    viewport.scrollTop = 4000;
    await expect.poll(() => queryParts<HTMLElement>(root, "option")[0].dataset.index).not.toBe("0");

    trigger.click();
    await waitForChanges();
    await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    // A closed list keeps no rows.
    expect(host.shadowRoot?.querySelectorAll('[role="option"]').length).toBe(0);

    trigger.click();
    await waitForChanges();
    expect(queryParts<HTMLElement>(root, "option")[0].dataset.index).toBe("0");
  });

  it("opens on a selected option far down the list", async () => {
    const { root, waitForChanges } = await render(
      <qui-select items={accounts} value={["account-30"]} />,
    );
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    queryPartIn<HTMLButtonElement>(host, "trigger").click();
    await waitForChanges();

    const viewport = queryPartIn(host, "viewport");
    const selected = (): DOMRect | undefined =>
      host.shadowRoot?.querySelector('[aria-selected="true"]')?.getBoundingClientRect();
    await expect
      .poll(() => selected()?.bottom)
      .toBeLessThanOrEqual(viewport.getBoundingClientRect().bottom);
    expect(selected()?.top).toBeGreaterThanOrEqual(viewport.getBoundingClientRect().top);
  });

  it("highlights the option under the pointer, except disabled ones", async () => {
    const { root, waitForChanges } = await render(
      <qui-select
        items={[
          { value: "a", label: "A", disabled: false },
          { value: "b", label: "B", disabled: false },
          { value: "c", label: "C", disabled: true },
        ]}
      />,
    );
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    queryPartIn<HTMLButtonElement>(host, "trigger").click();
    await waitForChanges();
    const options = queryParts<HTMLElement>(root, "option");

    options[1].dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
    await waitForChanges();
    options[2].dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
    await waitForChanges();

    expect(options.map((option) => option.dataset.highlighted)).toEqual([undefined, "", undefined]);
  });

  it("restores form state and clears an empty selection", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-select name="account" items={accounts} />
      </form>,
    );
    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const restore = Reflect.get(host, "formStateRestoreCallback") as (state: string) => void;

    restore.call(host, JSON.stringify(["account-2"]));
    await waitForChanges();
    await expect(host.getValue()).resolves.toEqual(["account-2"]);

    restore.call(host, JSON.stringify([]));
    await waitForChanges();
    await expect(host.getValue()).resolves.toEqual([]);
    expect(new FormData(form).has("account")).toBe(false);
  });

  it("restores multiple selections", async () => {
    const { root, waitForChanges } = await render(<qui-select multiple items={accounts} />);
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const restore = Reflect.get(host, "formStateRestoreCallback") as (state: string) => void;

    restore.call(host, JSON.stringify(["account-1", "account-3"]));
    await waitForChanges();
    await expect(host.getValue()).resolves.toEqual(["account-1", "account-3"]);

    restore.call(host, JSON.stringify([]));
    await waitForChanges();
    await expect(host.getValue()).resolves.toEqual([]);
  });

  it("reflects its form name and submits selected values", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-select name="account" items={accounts} />
      </form>,
    );
    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const trigger = queryPartIn<HTMLButtonElement>(host, "trigger");

    trigger.click();
    await waitForChanges();
    await expect.poll(() => queryParts(host, "option").length).toBeGreaterThan(0);

    const option = queryParts<HTMLElement>(host, "option").find(
      (candidate) => candidate.dataset.value === "account-2",
    );
    if (option === undefined) {
      throw new Error("Expected account-2 to be rendered");
    }
    option.click();
    await waitForChanges();

    expect(host.getAttribute("name")).toBe("account");
    expect(new FormData(form).get("account")).toBe("account-2");

    host.name = "renamed";
    await waitForChanges();

    expect(host.getAttribute("name")).toBe("renamed");
    expect(new FormData(form).get("renamed")).toBe("account-2");
    expect(new FormData(form).get("account")).toBeNull();
  });

  it("updates the FormData key when the name changes in multiple mode", async () => {
    const { root, waitForChanges } = await render(
      <form>
        <qui-select name="first" multiple items={accounts} />
      </form>,
    );
    const form = resolveForm(root);
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const trigger = queryPartIn<HTMLButtonElement>(host, "trigger");

    trigger.click();
    await waitForChanges();
    await expect.poll(() => queryParts(host, "option").length).toBeGreaterThan(0);

    const option = queryParts<HTMLElement>(host, "option").find(
      (candidate) => candidate.dataset.value === "account-2",
    );
    if (option === undefined) {
      throw new Error("Expected account-2 to be rendered");
    }
    option.click();
    await waitForChanges();

    expect(new FormData(form).get("first")).toBe("account-2");

    host.name = "second";
    await waitForChanges();

    expect(host.getAttribute("name")).toBe("second");
    expect(new FormData(form).get("second")).toBe("account-2");
    expect(new FormData(form).get("first")).toBeNull();

    host.name = undefined;
    await waitForChanges();

    expect(host.hasAttribute("name")).toBe(false);
    expect(new FormData(form).get("second")).toBeNull();
  });

  it("closes when the open trigger is clicked again", async () => {
    const { root, waitForChanges } = await render(
      <qui-select items={accounts}>
        <span slot="placeholder">Pick an account</span>
      </qui-select>,
    );
    const trigger = queryPartIn<HTMLButtonElement>(root, "trigger");

    trigger.click();
    await waitForChanges();
    await expect.poll(() => queryParts(root, "option").length).toBeGreaterThan(0);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    pointerDown(trigger);
    trigger.click();
    await waitForChanges();
    await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("false");

    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("focuses the internal trigger button", async () => {
    const { root, waitForChanges } = await render(<qui-select items={accounts} />);
    const trigger = queryPartIn<HTMLButtonElement>(root, "trigger");

    await resolveHost<HTMLQuiSelectElement>(root, "qui-select").focusControl();
    await waitForChanges();

    expectFocusedDeep(trigger);
  });
});

describe("qui-select field colors", () => {
  it("applies field color custom properties to the trigger", async () => {
    const { root, waitForChanges } = await render(
      <qui-select items={accounts} value={["account-1"]} />,
    );
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const trigger = queryPartIn<HTMLButtonElement>(host, "trigger");
    trigger.style.setProperty("transition", "none", "important");

    host.style.setProperty("--qui-field-container-color", "rgb(1, 2, 3)");
    host.style.setProperty("--qui-field-outline-color", "rgb(4, 5, 6)");
    host.style.setProperty("--qui-field-outline-hover-color", "rgb(4, 5, 6)");
    host.style.setProperty("--qui-field-text-color", "rgb(7, 8, 9)");
    host.style.setProperty("--qui-field-error-color", "rgb(10, 11, 12)");
    await waitForChanges();

    expect(getComputedStyle(trigger).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(trigger).borderTopColor).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(trigger).color).toBe("rgb(7, 8, 9)");

    host.style.setProperty("--qui-field-outline-hover-color", "rgb(10, 11, 12)");
    host.invalid = true;
    await waitForChanges();
    expect(getComputedStyle(trigger).borderTopColor).toBe("rgb(10, 11, 12)");
  });

  it("applies the placeholder color when empty", async () => {
    const { root } = await render(
      <qui-select items={accounts}>
        <span slot="placeholder">Pick</span>
      </qui-select>,
    );
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const trigger = queryPartIn<HTMLButtonElement>(host, "trigger");

    host.style.setProperty("--qui-field-placeholder-color", "rgb(13, 14, 15)");

    expect(getComputedStyle(trigger).color).toBe("rgb(13, 14, 15)");
  });
});

function setOptionListColors(host: HTMLElement): void {
  host.style.setProperty("--qui-option-list-container-color", "rgb(1, 2, 3)");
  host.style.setProperty("--qui-option-list-border-color", "rgb(4, 5, 6)");
  host.style.setProperty("--qui-option-list-option-color", "rgb(7, 8, 9)");
  host.style.setProperty("--qui-option-list-option-selected-color", "rgb(10, 11, 12)");
  host.style.setProperty("--qui-option-list-option-selected-text-color", "rgb(13, 14, 15)");
  host.style.setProperty("--qui-option-list-indicator-color", "rgb(16, 17, 18)");
}

describe("qui-select option colors", () => {
  it("applies option list color custom properties", async () => {
    const { root, waitForChanges } = await render(
      <qui-select items={accounts} value={["account-1"]} />,
    );
    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const trigger = queryPartIn<HTMLButtonElement>(host, "trigger");

    trigger.click();
    await waitForChanges();
    await expect.poll(() => queryParts(root, "option").length).toBeGreaterThan(0);

    const listbox = queryPartIn(root, "listbox");
    const selected = queryParts<HTMLElement>(root, "option").find(
      (option) => option.dataset.value === "account-1",
    );
    if (selected === undefined) {
      throw new Error("Expected the selected option");
    }
    const indicator = selected.querySelector<HTMLElement>('[part~="option-indicator"]');
    if (indicator === null) {
      throw new Error("Expected the option indicator");
    }

    setOptionListColors(host);
    // The active option is shaded, so move on from it.
    pressKey(trigger, "ArrowDown");
    await waitForChanges();

    expect(getComputedStyle(listbox).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(listbox).borderTopColor).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(selected).backgroundColor).toBe("rgb(10, 11, 12)");
    expect(getComputedStyle(selected).color).toBe("rgb(13, 14, 15)");
    expect(getComputedStyle(indicator).color).toBe("rgb(16, 17, 18)");
  });

  it.each([true, false])(
    "shades the active selected option when multiple is %s",
    async (multiple) => {
      const { root, waitForChanges } = await render(
        <qui-select
          multiple={multiple}
          items={accounts}
          value={multiple ? ["account-1", "account-2"] : ["account-1"]}
        />,
      );
      const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
      const trigger = queryPartIn<HTMLButtonElement>(host, "trigger");
      trigger.click();
      await waitForChanges();
      await expect.poll(() => queryParts(root, "option").length).toBeGreaterThan(0);
      const [first] = queryParts<HTMLElement>(root, "option");
      expect(first.dataset.highlighted).toBe("");
      const active = getComputedStyle(first).backgroundColor;

      pressKey(trigger, "ArrowDown");
      await waitForChanges();

      expect(first.dataset.highlighted).toBeUndefined();
      expect(getComputedStyle(first).backgroundColor).not.toBe(active);
    },
  );

  it("applies the empty-state color", async () => {
    const { root, waitForChanges } = await render(<qui-select items={[]} open />);
    await waitForChanges();
    await vi.waitFor(() => queryPartIn(root, "empty"));

    const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
    const empty = queryPartIn(root, "empty");
    host.style.setProperty("--qui-option-list-empty-color", "rgb(19, 20, 21)");

    expect(getComputedStyle(empty).color).toBe("rgb(19, 20, 21)");
  });
});
