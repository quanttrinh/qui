import { describe, expect, it } from "@stencil/vitest";
import { onTestFinished } from "vitest";
import { userEvent } from "vitest/browser";

import { queryPartIn } from "../../../tests/test-utils/component";
import { queryParts } from "../../../tests/test-utils/shadow";

/** Parses markup like a page does, so every prop comes from its attribute. */
async function parse<T extends HTMLElement & { componentOnReady: () => Promise<unknown> }>(
  html: string,
): Promise<T> {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  onTestFinished(() => {
    container.remove();
  });
  const host = container.firstElementChild as T;
  await customElements.whenDefined(host.localName);
  await host.componentOnReady();
  return host;
}

const options =
  '<qui-option value="free">Free</qui-option><qui-option value="pro">Pro</qui-option>';

describe("attributes in HTML", () => {
  it("opens a dialog without making it modal", async () => {
    const host = await parse<HTMLQuiDialogElement>(
      '<qui-dialog default-open non-modal closedby="none">Body</qui-dialog>',
    );
    const dialog = queryPartIn<HTMLDialogElement>(host, "dialog");

    await expect.poll(() => dialog.open).toBe(true);
    expect(dialog.matches(":modal")).toBe(false);
    expect(dialog.getAttribute("closedby")).toBe("none");
  });

  it.each(["qui-select", "qui-combobox"])("%s takes one value", async (tag) => {
    const host = await parse<HTMLQuiSelectElement>(
      `<${tag} value="pro" placeholder="Pick">${options}</${tag}>`,
    );
    await expect(host.getValue()).resolves.toEqual(["pro"]);

    host.setAttribute("value", "");
    await expect.poll(() => host.getValue()).toEqual([]);
  });

  it.each(["qui-select", "qui-combobox"])("%s ignores text in property-only props", async (tag) => {
    const host = await parse<HTMLQuiSelectElement>(
      `<${tag} items="abc" filter="abc" default-value="free">${options}</${tag}>`,
    );
    queryPartIn<HTMLButtonElement>(host, "trigger").click();
    await expect.poll(() => queryParts(host, "option").length).toBe(2);
  });

  it("keeps a single select open after a selection", async () => {
    const host = await parse<HTMLQuiSelectElement>(`<qui-select keep-open>${options}</qui-select>`);
    const trigger = queryPartIn<HTMLButtonElement>(host, "trigger");
    trigger.click();
    await expect.poll(() => queryParts(host, "option").length).toBe(2);

    queryParts<HTMLElement>(host, "option")[1].click();
    await expect.poll(() => host.getValue()).toEqual(["pro"]);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it.each([
    ["input", false, true],
    ["click", true, true],
    ["manual", false, false],
  ])("opens a combobox on %s", async (openOn, onClick, onInput) => {
    const host = await parse<HTMLQuiComboboxElement>(
      `<qui-combobox open-on="${openOn}">${options}</qui-combobox>`,
    );
    const input = queryPartIn<HTMLInputElement>(host, "input");

    await userEvent.click(input);
    await expect.poll(() => input.getAttribute("aria-expanded")).toBe(String(onClick));
    await userEvent.type(input, "p");
    await expect.poll(() => input.getAttribute("aria-expanded")).toBe(String(onInput));
  });

  it("expands one accordion item", async () => {
    const host = await parse<HTMLQuiAccordionElement>(
      `<qui-accordion default-value="a"><qui-accordion-item value="a">
        <qui-accordion-trigger>A</qui-accordion-trigger>
        <qui-accordion-content>Content</qui-accordion-content>
      </qui-accordion-item></qui-accordion>`,
    );
    const trigger = host.querySelector("qui-accordion-trigger") as HTMLElement;
    await expect
      .poll(() => queryPartIn(trigger, "trigger").getAttribute("aria-expanded"))
      .toBe("true");
  });

  it("closes an option list on Escape without closing the dialog around it", async () => {
    const dialog = await parse<HTMLQuiDialogElement>(
      `<qui-dialog default-open><qui-select>${options}</qui-select></qui-dialog>`,
    );
    const select = dialog.querySelector("qui-select") as HTMLQuiSelectElement;
    await select.componentOnReady();
    const trigger = queryPartIn<HTMLButtonElement>(select, "trigger");
    await userEvent.click(trigger);
    await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("true");

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("false");
    await expect(dialog.isDialogOpen()).resolves.toBe(true);
  });
});
