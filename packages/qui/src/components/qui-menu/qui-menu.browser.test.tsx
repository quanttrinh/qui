import { describe, expect, h, it, render, vi } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import { queryControl, queryHost, resolveHost } from "../../../tests/test-utils/component";
import { expectFocusedDeep } from "../../../tests/test-utils/interactions";

async function mount(trigger = <qui-button slot="trigger">Actions</qui-button>) {
  const rendered = await render(
    <div>
      <qui-menu>
        {trigger}
        <qui-menu-item id="rename">Rename</qui-menu-item>
        <qui-menu-item id="export" disabled>
          Export
        </qui-menu-item>
        <hr />
        <qui-menu-item id="duplicate">Duplicate</qui-menu-item>
        <qui-menu-item id="delete" destructive>
          Delete
        </qui-menu-item>
      </qui-menu>
      <button id="after" type="button">
        After
      </button>
    </div>,
  );
  const { root } = rendered;
  const host = resolveHost<HTMLQuiMenuElement>(root, "qui-menu");
  const menu = queryControl<HTMLElement>(host, "[role=menu]");
  const triggerHost = queryHost(host, "[slot=trigger]");
  return {
    ...rendered,
    host,
    menu,
    button:
      triggerHost instanceof HTMLButtonElement
        ? triggerHost
        : queryControl<HTMLButtonElement>(triggerHost, "button"),
    item: (id: string) => queryControl<HTMLButtonElement>(queryHost(host, `#${id}`), "button"),
    isOpen: () => menu.matches(":popover-open"),
  };
}

describe("qui-menu", () => {
  it("describes its state on the trigger", async () => {
    const { button, host, isOpen, menu, waitForChanges } = await mount();
    expect(button.getAttribute("aria-haspopup")).toBe("menu");
    expect(button.getAttribute("aria-expanded")).toBe("false");

    await userEvent.click(button);
    await waitForChanges();

    expect(isOpen()).toBe(true);
    await expect.poll(() => button.getAttribute("aria-expanded")).toBe("true");
    expect(menu.ariaLabelledByElements).toEqual([queryHost(host, "[slot=trigger]")]);
    expectFocusedDeep(menu);
  });

  it("works with a native button", async () => {
    const { button, isOpen } = await mount(
      <button slot="trigger" type="button">
        Actions
      </button>,
    );
    expect(button.getAttribute("aria-expanded")).toBe("false");

    await userEvent.click(button);

    expect(isOpen()).toBe(true);
    await expect.poll(() => button.getAttribute("aria-expanded")).toBe("true");
  });

  it("closes on a second click", async () => {
    const { button, isOpen } = await mount();

    await userEvent.click(button);
    await userEvent.click(button);
    expect(isOpen()).toBe(false);

    await userEvent.click(button);
    expect(isOpen()).toBe(true);
  });

  it.each(["{Enter}", " ", "{ArrowDown}"])("opens on its first item with %s", async (key) => {
    const { button, isOpen, item } = await mount();

    button.focus();
    await userEvent.keyboard(key);

    expect(isOpen()).toBe(true);
    expectFocusedDeep(item("rename"));
  });

  it("moves through enabled items and wraps around", async () => {
    const { button, item } = await mount();
    button.focus();

    await userEvent.keyboard("{ArrowUp}");
    expectFocusedDeep(item("delete"));
    await userEvent.keyboard("{ArrowDown}");
    expectFocusedDeep(item("rename"));
    await userEvent.keyboard("{ArrowDown}");
    expectFocusedDeep(item("duplicate"));
    await userEvent.keyboard("{End}");
    expectFocusedDeep(item("delete"));
    await userEvent.keyboard("{Home}");
    expectFocusedDeep(item("rename"));
  });

  it("jumps between items that start with the typed character", async () => {
    const { button, item } = await mount();

    await userEvent.click(button);
    await userEvent.keyboard("d");
    expectFocusedDeep(item("duplicate"));
    await userEvent.keyboard("D");
    expectFocusedDeep(item("delete"));
    await userEvent.keyboard("d");
    expectFocusedDeep(item("duplicate"));
  });

  it("closes with Escape and returns focus", async () => {
    const { button, isOpen } = await mount();
    button.focus();
    await userEvent.keyboard("{Enter}");

    await userEvent.keyboard("{Escape}");

    expect(isOpen()).toBe(false);
    expectFocusedDeep(button);
  });

  it("leaves with Tab", async () => {
    const { button, isOpen, root } = await mount();
    button.focus();
    await userEvent.keyboard("{Enter}");

    await userEvent.keyboard("{Tab}");

    expect(isOpen()).toBe(false);
    expect(button.matches(":focus")).toBe(false);
    // WebKit skips buttons with Tab, as Safari does by default.
    expect([root.querySelector("#after"), document.body]).toContain(document.activeElement);
  });

  it("runs an action once and closes first", async () => {
    const { button, host, isOpen, item } = await mount();
    const states: boolean[] = [];
    queryHost(host, "#duplicate").addEventListener("click", () => states.push(isOpen()));

    await userEvent.click(button);
    await userEvent.click(item("duplicate"));

    expect(states).toEqual([false]);
    expectFocusedDeep(button);
  });

  it("does not run or focus a disabled action", async () => {
    const { button, host, isOpen, item } = await mount();
    const onClick = vi.fn();
    queryHost(host, "#export").addEventListener("click", onClick);

    await userEvent.click(button);
    item("export").click();

    expect(onClick).not.toHaveBeenCalled();
    expect(isOpen()).toBe(true);
  });

  it("closes on a click elsewhere without taking focus back", async () => {
    const { button, isOpen, root } = await mount();
    const after = queryHost<HTMLButtonElement>(root, "#after");
    after.style.marginInlineStart = "400px";
    await userEvent.click(button);

    await userEvent.click(after);

    expect(isOpen()).toBe(false);
    expect(button.matches(":focus")).toBe(false);
  });

  it("closes when focus moves elsewhere", async () => {
    const { host, isOpen, root } = await mount();
    await host.show();
    expect(isOpen()).toBe(true);

    queryHost<HTMLButtonElement>(root, "#after").focus();

    expect(isOpen()).toBe(false);
  });

  it("reports opening and closing, and answers to its methods", async () => {
    const { host, item } = await mount();
    const states: boolean[] = [];
    host.addEventListener("openchange", (event) => states.push(event.detail.open));

    await host.show();
    expectFocusedDeep(item("rename"));
    await expect.poll(() => states).toEqual([true]);
    await host.close();
    await expect.poll(() => states).toEqual([true, false]);
  });

  it("closes only itself inside a dialog", async () => {
    const { root } = await render(
      <qui-dialog defaultOpen>
        <qui-menu>
          <qui-button slot="trigger">Actions</qui-button>
          <qui-menu-item>Rename</qui-menu-item>
        </qui-menu>
      </qui-dialog>,
    );
    const dialog = resolveHost<HTMLQuiDialogElement>(root, "qui-dialog");
    const host = resolveHost<HTMLQuiMenuElement>(root, "qui-menu");
    await host.show();

    await userEvent.keyboard("{Escape}");

    expect(queryControl(host, "[role=menu]").matches(":popover-open")).toBe(false);
    expect(await dialog.isDialogOpen()).toBe(true);
  });

  it("lets an action open a dialog that returns focus to the trigger", async () => {
    const { button, host, item } = await mount();
    const dialog = document.createElement("dialog");
    dialog.innerHTML = "<button type='button'>OK</button>";
    document.body.append(dialog);
    queryHost(host, "#rename").addEventListener("click", () => {
      dialog.showModal();
    });

    await userEvent.click(button);
    await userEvent.click(item("rename"));
    expect(dialog.contains(document.activeElement)).toBe(true);
    dialog.close();

    expectFocusedDeep(button);
    dialog.remove();
  });

  it("opens under its trigger", async () => {
    const { button, menu } = await mount();

    await userEvent.click(button);

    const trigger = button.getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    expect(Math.round(box.top - trigger.bottom)).toBe(4);
    expect(Math.round(box.left - trigger.left)).toBe(0);
  });
});
