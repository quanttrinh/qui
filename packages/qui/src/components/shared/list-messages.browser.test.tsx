import { describe, expect, h, it, render } from "@stencil/vitest";

import { queryHost, queryPartIn } from "../../../tests/test-utils/component";

const items = [{ disabled: false, label: "Room", value: "room" }];

/** The text an app put in a slot. */
function shown(root: HTMLElement, name: string): string | undefined {
  return root.shadowRoot
    ?.querySelector<HTMLSlotElement>(`slot[name="${name}"]`)
    ?.assignedElements()
    .map((element) => element.textContent)
    .join("");
}

describe("list messages", () => {
  it("shows the app's placeholder and empty message in a select", async () => {
    const { root } = await render(
      <qui-select open items={[]}>
        <b slot="placeholder">Choose a room</b>
        <b slot="empty">No rooms left</b>
      </qui-select>,
    );

    expect(shown(root, "placeholder")).toBe("Choose a room");
    expect(shown(root, "empty")).toBe("No rooms left");
    expect(queryPartIn(root, "listbox")).toBeVisible();
    expect(queryPartIn(root, "trigger")).toHaveAttribute("aria-expanded", "true");
  });

  it("swaps the loading and empty messages of a combobox", async () => {
    const { root, setProps } = await render(
      <qui-combobox open loading items={[]}>
        <b slot="loading">Finding rooms</b>
        <b slot="empty">No rooms left</b>
      </qui-combobox>,
    );
    expect(shown(root, "loading")).toBe("Finding rooms");

    await setProps({ loading: false });
    expect(shown(root, "empty")).toBe("No rooms left");
  });

  it.each(["qui-select", "qui-combobox"])("shows no list in %s without options", async (tag) => {
    const { root, setProps } = await render(h(tag, { items: [], open: true }));
    const control = root.localName === tag ? root : queryHost(root, tag);
    const combobox = control.shadowRoot?.querySelector('[role="combobox"]');

    expect(queryPartIn(control, "listbox")).not.toBeVisible();
    expect(combobox).toHaveAttribute("aria-expanded", "false");

    await setProps({ items });
    expect(queryPartIn(control, "listbox")).toBeVisible();
    expect(combobox).toHaveAttribute("aria-expanded", "true");
  });
});
