import { describe, expect, h, it, render } from "@stencil/vitest";
import { onTestFinished } from "vitest";
import { page, userEvent } from "vitest/browser";

import type { OptionItem, OptionRow } from "../../../helpers/option";

import { queryPartIn, resolveHost } from "../../../../../../tests/test-utils/component";
import { nextFrame } from "../../../../../../tests/test-utils/dom-ready";
import { queryParts } from "../../../../../../tests/test-utils/shadow";

type OptionControl = HTMLQuiSelectElement | HTMLQuiComboboxElement;

const cities: OptionItem[] = Array.from({ length: 500 }, (_entry, index) => ({
  value: `city ${index}`,
  label: `City ${index}`,
  disabled: false,
}));

function rowsOf(event: Event): OptionRow[] {
  return (event as CustomEvent<OptionRow[]>).detail;
}

/** Renders rows as an app would: one child per row, replaced on every event. */
function fillRows(host: OptionControl): OptionRow[][] {
  const sent: OptionRow[][] = [];
  host.addEventListener("optionrows", (event) => {
    const rows = rowsOf(event);
    sent.push(rows);
    for (const old of host.querySelectorAll(".row")) {
      old.remove();
    }
    host.append(
      ...rows.map(({ item, slot }) => {
        const row = document.createElement("span");
        row.className = "row";
        row.slot = slot;
        row.textContent = `Custom ${item.label}`;
        return row;
      }),
    );
  });
  return sent;
}

function slotOf(option: HTMLElement): HTMLSlotElement {
  const slot = option.querySelector("slot");
  if (slot === null) {
    throw new Error("Expected the option to have a slot");
  }
  return slot;
}

async function settled(sent: readonly unknown[]): Promise<void> {
  let count = -1;
  await expect
    .poll(async () => {
      const same = count === sent.length;
      count = sent.length;
      await nextFrame();
      await nextFrame();
      return same;
    })
    .toBe(true);
}

describe.each(["qui-select", "qui-combobox"] as const)("%s option rows", (tag) => {
  const Control = tag;

  async function open(items?: OptionItem[], children?: OptionItem[]) {
    const { root, waitForChanges } = await render(
      <Control items={items}>
        {children?.map(({ label, value }) => (
          <qui-option value={value}>{label}</qui-option>
        ))}
      </Control>,
    );
    const host = resolveHost<OptionControl>(root, tag);
    const sent = fillRows(host);
    queryPartIn<HTMLButtonElement>(host, "trigger").click();
    await waitForChanges();
    await settled(sent);
    return { host, root, sent, waitForChanges };
  }

  it("shows slotted content, names the option by it, and selects it on click", async () => {
    const { host } = await open(cities.slice(0, 3));

    const option = page.getByRole("option", { name: "Custom City 1", exact: true });
    await expect.element(option).toBeVisible();
    await userEvent.click(host.querySelectorAll(".row")[1]);

    await expect(host.getValue()).resolves.toEqual(["city 1"]);
  });

  it("falls back to the label for a row the app does not render", async () => {
    const { host, root } = await open(cities.slice(0, 2));
    host.querySelector(".row")?.remove();

    const [first, second] = queryParts<HTMLElement>(root, "option");
    expect(slotOf(first).assignedElements()).toEqual([]);
    expect(slotOf(first).textContent).toBe("City 0");
    expect(slotOf(second).assignedElements()).toHaveLength(1);
  });

  it("sends only the visible rows while scrolling, and none once closed", async () => {
    const { host, root, sent, waitForChanges } = await open(cities);
    const viewport = queryPartIn(host, "viewport");

    viewport.scrollTop = 2000;
    await nextFrame();
    viewport.scrollTop = 15_000;
    await nextFrame();
    viewport.scrollTop = 4000;
    await waitForChanges();
    await settled(sent);

    const options = queryParts<HTMLElement>(root, "option");
    expect(host.querySelectorAll(".row")).toHaveLength(options.length);
    expect(options.length).toBeLessThan(40);
    for (const option of options) {
      expect(slotOf(option).assignedElements()[0]?.textContent).toBe(
        `Custom City ${option.dataset.index}`,
      );
    }

    queryPartIn<HTMLButtonElement>(host, "trigger").click();
    await expect.poll(() => sent.at(-1)).toEqual([]);
    expect(host.querySelectorAll(".row")).toHaveLength(0);
  });

  it("measures rows by their slotted content", async () => {
    const style = document.createElement("style");
    style.textContent = ".row { display: block; height: 80px; }";
    document.head.append(style);
    onTestFinished(() => {
      style.remove();
    });
    const { host, root } = await open(cities);

    const [first, second] = queryParts<HTMLElement>(root, "option");
    await expect
      .poll(() => second.getBoundingClientRect().top - first.getBoundingClientRect().top)
      .toBeGreaterThanOrEqual(80);
    await expect
      .poll(() => queryPartIn(host, "viewport").scrollHeight)
      .toBeGreaterThan(cities.length * 38 + 200);
  });

  it("does not loop when the app rebuilds `items` for every event", async () => {
    const { host, sent } = await open(cities.slice(0, 3));
    host.addEventListener("optionrows", () => {
      host.items = structuredClone(cities.slice(0, 4));
    });
    host.items = cities.slice(0, 4);
    await settled(sent);

    expect(sent.map((rows) => rows.length)).toEqual([3, 4]);
  });

  it("keeps following `qui-option` children beside slotted rows", async () => {
    const { host, sent } = await open(undefined, cities.slice(0, 2));
    expect(sent.map((rows) => rows.length)).toEqual([2]);

    const added = document.createElement("qui-option");
    added.setAttribute("value", "new");
    added.textContent = "New";
    host.append(added);
    await expect
      .poll(() => sent.at(-1)?.map(({ item }) => item.label))
      .toEqual(["City 0", "City 1", "New"]);
    await settled(sent);
    expect(sent).toHaveLength(2);
  });
});

it("reports selection changes while a multiple select stays open", async () => {
  const { root, waitForChanges } = await render(<qui-select multiple items={cities.slice(0, 2)} />);
  const host = resolveHost<HTMLQuiSelectElement>(root, "qui-select");
  const sent = fillRows(host);
  queryPartIn<HTMLButtonElement>(host, "trigger").click();
  await waitForChanges();
  queryParts<HTMLElement>(root, "option")[1].click();
  await expect.poll(() => sent.at(-1)?.map(({ selected }) => selected)).toEqual([false, true]);
});
