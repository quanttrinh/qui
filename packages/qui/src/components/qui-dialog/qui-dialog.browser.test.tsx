import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import { expectAriaElements } from "../../../tests/test-utils/aria";
import { queryHost, queryPartIn, resolveHost } from "../../../tests/test-utils/component";

function dialogHost(root: HTMLElement): HTMLQuiDialogElement {
  return resolveHost<HTMLQuiDialogElement>(root, "qui-dialog");
}

function queryDialog(root: HTMLElement): HTMLDialogElement {
  return queryPartIn<HTMLDialogElement>(dialogHost(root), "dialog");
}

function queryControls(root: HTMLElement): {
  trigger: HTMLButtonElement;
  close: HTMLButtonElement;
} {
  const trigger = queryPartIn<HTMLButtonElement>(queryHost(root, "qui-dialog-trigger"), "trigger");
  const close = queryPartIn<HTMLButtonElement>(queryHost(root, "qui-dialog-close"), "close");
  return { trigger, close };
}

interface DialogParts {
  dialog: HTMLDialogElement;
  titleHost: HTMLElement;
  descriptionHost: HTMLElement;
  trigger: HTMLButtonElement;
  close: HTMLButtonElement;
}

function queryParts(root: HTMLElement): DialogParts {
  return {
    dialog: queryDialog(root),
    titleHost: queryHost(root, "qui-dialog-title"),
    descriptionHost: queryHost(root, "qui-dialog-description"),
    ...queryControls(root),
  };
}

function expectScrollLocked(locked: boolean): void {
  expect(Object.hasOwn(document.documentElement.dataset, "quiScrollLocked")).toBe(locked);
}

function expectContentWiring({
  titleHost,
  descriptionHost,
}: Pick<DialogParts, "titleHost" | "descriptionHost">): void {
  expect(titleHost).toHaveTextContent("Title");
  expect(descriptionHost).toHaveTextContent("Description");
  expect(queryPartIn(titleHost, "title")).toHaveAttribute("part", "title");
  expect(queryPartIn(descriptionHost, "description")).toHaveAttribute("part", "description");
}

function expectDialogAria(
  dialog: HTMLDialogElement,
  titleHost: HTMLElement,
  descriptionHost: HTMLElement,
): void {
  expectAriaElements(dialog, {
    ariaLabelledByElements: [titleHost],
    ariaDescribedByElements: [descriptionHost],
  });
}

describe("qui-dialog", () => {
  it("opens modally from its trigger and closes from its close button", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-dialog>
        <qui-dialog-trigger slot="trigger">Open</qui-dialog-trigger>
        <qui-dialog-title>Title</qui-dialog-title>
        <qui-dialog-description>Description</qui-dialog-description>
        <qui-dialog-actions>
          <qui-dialog-close>Close</qui-dialog-close>
        </qui-dialog-actions>
      </qui-dialog>,
    );

    await waitForChanges();

    const spy = spyOnEvent("openchange");
    const { dialog, titleHost, descriptionHost, trigger, close } = queryParts(root);

    expectContentWiring({ titleHost, descriptionHost });

    trigger.click();
    await waitForChanges();

    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute("role")).toBe("dialog");
    expectDialogAria(dialog, titleHost, descriptionHost);
    expect(spy.firstEvent?.detail).toEqual({ open: true, returnValue: "" });
    expectScrollLocked(true);

    close.click();
    await waitForChanges();

    expect(dialog.open).toBe(false);
    expect(spy.lastEvent?.detail).toEqual({ open: false, returnValue: "" });
    expectScrollLocked(false);
  });

  it("opens and closes from the open prop", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-dialog>
        <qui-dialog-title>Title</qui-dialog-title>
      </qui-dialog>,
    );

    await waitForChanges();

    const dialog = queryDialog(root);

    await setProps({ open: true });
    await waitForChanges();
    expect(dialog.open).toBe(true);
    expectScrollLocked(true);

    await setProps({ open: false });
    await waitForChanges();
    expect(dialog.open).toBe(false);
    expectScrollLocked(false);
  });

  it("reopens when modality changes while open", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-dialog open>
        <qui-dialog-title>Title</qui-dialog-title>
      </qui-dialog>,
    );

    await waitForChanges();
    const dialog = queryDialog(root);

    expect(dialog.matches(":modal")).toBe(true);
    expectScrollLocked(true);

    await setProps({ modal: false });
    await waitForChanges();

    expect(dialog.open).toBe(true);
    expect(dialog.matches(":modal")).toBe(false);
    expectScrollLocked(false);
  });

  it("switches from non-modal to modal without closing", async () => {
    const { root, setProps, spyOnEvent, waitForChanges } = await render(
      <qui-dialog open modal={false}>
        <qui-dialog-title>Title</qui-dialog-title>
      </qui-dialog>,
    );

    await waitForChanges();
    const spy = spyOnEvent("openchange");
    const dialog = queryDialog(root);
    const host = root as unknown as { isDialogOpen: () => Promise<boolean> };

    expect(dialog.matches(":modal")).toBe(false);
    expectScrollLocked(false);
    expect(await host.isDialogOpen()).toBe(true);

    await setProps({ modal: true });
    await waitForChanges();

    expect(dialog.open).toBe(true);
    expect(dialog.matches(":modal")).toBe(true);
    expect(await host.isDialogOpen()).toBe(true);
    expectScrollLocked(true);
    expect(spy).toHaveReceivedEventTimes(0);
  });

  it("clears and restores description ARIA when the description changes", async () => {
    const { root, waitForChanges } = await render(
      <qui-dialog open>
        <qui-dialog-trigger slot="trigger">Open</qui-dialog-trigger>
        <qui-dialog-title>Title</qui-dialog-title>
        <qui-dialog-description>Description</qui-dialog-description>
      </qui-dialog>,
    );

    await waitForChanges();
    const dialog = queryDialog(root);
    const descriptionHost = queryHost(root, "qui-dialog-description");
    expectAriaElements(dialog, { ariaDescribedByElements: [descriptionHost] });

    descriptionHost.remove();
    await waitForChanges();
    expectAriaElements(dialog, { ariaDescribedByElements: [] });

    root.append(descriptionHost);
    await waitForChanges();
    expectAriaElements(dialog, { ariaDescribedByElements: [descriptionHost] });
  });
});

describe("qui-dialog scroll behavior", () => {
  it("updates the scroll lock when preventScroll changes while open", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-dialog open preventScroll={false}>
        <qui-dialog-title>Title</qui-dialog-title>
      </qui-dialog>,
    );

    await waitForChanges();
    expectScrollLocked(false);

    await setProps({ preventScroll: true });
    await waitForChanges();
    expectScrollLocked(true);

    await setProps({ preventScroll: false });
    await waitForChanges();
    expectScrollLocked(false);

    expect(queryDialog(root).open).toBe(true);
  });

  it("keeps the scroll lock until every open modal dialog closes", async () => {
    const { root, waitForChanges } = await render(
      <div>
        <qui-dialog defaultOpen>
          <qui-dialog-title>First</qui-dialog-title>
        </qui-dialog>
        <qui-dialog defaultOpen>
          <qui-dialog-title>Second</qui-dialog-title>
        </qui-dialog>
      </div>,
    );

    await waitForChanges();
    const dialogs = [...root.querySelectorAll<HTMLElement>("qui-dialog")];
    const first = dialogs[0] as unknown as { close: () => Promise<void> };
    const second = dialogs[1] as unknown as { close: () => Promise<void> };
    expectScrollLocked(true);

    await first.close();
    await waitForChanges();
    expectScrollLocked(true);

    await second.close();
    await waitForChanges();
    expectScrollLocked(false);
  });

  it("restores the scroll lock when an open modal dialog reconnects", async () => {
    const { root, waitForChanges } = await render(
      <qui-dialog open>
        <qui-dialog-title>Title</qui-dialog-title>
      </qui-dialog>,
    );

    await waitForChanges();
    const host = root.matches("qui-dialog") ? root : queryHost(root, "qui-dialog");
    const parent = host.parentElement;
    if (parent === null) {
      throw new TypeError("Expected the dialog to have a parent");
    }
    expectScrollLocked(true);

    host.remove();
    expectScrollLocked(false);
    parent.append(host);
    await waitForChanges();

    expectScrollLocked(true);
    expect(queryDialog(root).open).toBe(true);
  });

  it("clears title ARIA when the title is removed", async () => {
    const { root, waitForChanges } = await render(
      <qui-dialog open>
        <qui-dialog-title>Title</qui-dialog-title>
      </qui-dialog>,
    );

    await waitForChanges();
    const dialog = queryDialog(root);
    const titleHost = queryHost(root, "qui-dialog-title");
    expectAriaElements(dialog, { ariaLabelledByElements: [titleHost] });

    titleHost.remove();
    await waitForChanges();
    expectAriaElements(dialog, { ariaLabelledByElements: [] });

    root.append(titleHost);
    await waitForChanges();
    expectAriaElements(dialog, { ariaLabelledByElements: [titleHost] });
  });

  it("closes on an outside click and stays open for inside clicks", async () => {
    const { root, waitForChanges } = await render(
      <div>
        <button id="outside" type="button">
          Outside
        </button>
        <qui-dialog modal={false}>
          <qui-dialog-title>Title</qui-dialog-title>
        </qui-dialog>
      </div>,
    );
    await waitForChanges();

    const dialog = queryDialog(root);
    await queryHost<HTMLQuiDialogElement>(root, "qui-dialog").show();
    await waitForChanges();
    expect(dialog.open).toBe(true);

    // Native light dismiss (`closedby`) only reacts to trusted input.
    await userEvent.click(dialog);
    expect(dialog.open).toBe(true);

    await userEvent.click(root.querySelector("#outside") as HTMLButtonElement);
    await waitForChanges();
    expect(dialog.open).toBe(false);
  });

  it("closes a non-modal dialog on Escape unless closeOnEscape is false", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-dialog modal={false} closeOnInteractOutside={false}>
        <qui-dialog-title>Title</qui-dialog-title>
      </qui-dialog>,
    );
    await waitForChanges();
    const dialog = queryDialog(root);

    await (root as HTMLQuiDialogElement).show();
    await setProps({ closeOnEscape: false });
    await waitForChanges();
    await userEvent.keyboard("{Escape}");
    expect(dialog.open).toBe(true);

    await setProps({ closeOnEscape: true });
    await waitForChanges();
    await userEvent.keyboard("{Escape}");
    await waitForChanges();
    expect(dialog.open).toBe(false);
  });

  it("emits dialogcancel when the native dialog is cancelled", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-dialog modal={false} open>
        <qui-dialog-title>Title</qui-dialog-title>
      </qui-dialog>,
    );

    await waitForChanges();

    const spy = spyOnEvent("dialogcancel");
    const dialog = queryDialog(root);

    dialog.dispatchEvent(new Event("cancel", { bubbles: true, composed: true }));
    await waitForChanges();

    expect(spy).toHaveReceivedEvent();
  });
});

describe("qui-dialog native element", () => {
  it("follows the role and label props without re-rendering the trigger", async () => {
    const { root, spies, setProps } = await render(
      <qui-dialog>
        <qui-dialog-trigger slot="trigger">Open</qui-dialog-trigger>
        Body
      </qui-dialog>,
      { spyOn: { components: { "qui-dialog-trigger": { lifecycle: ["render"] } } } },
    );
    const triggerRenders = (): number => spies?.lifecycle.render?.mock.calls.length ?? 0;
    const baseline = triggerRenders();

    await setProps({ dialogRole: "alertdialog", dialogLabel: "Confirm" });

    expect(queryDialog(root)).toHaveAttribute("role", "alertdialog");
    expect(queryDialog(root)).toHaveAttribute("aria-label", "Confirm");
    expect(triggerRenders()).toBe(baseline);
  });

  it("keeps the trigger on the page and the body in the closed dialog", async () => {
    const { root } = await render(
      <qui-dialog>
        <qui-dialog-trigger slot="trigger">Open</qui-dialog-trigger>
        <p>Body</p>
      </qui-dialog>,
    );

    expect(queryHost(root, "qui-dialog-trigger").checkVisibility()).toBe(true);
    expect(queryHost(root, "p").checkVisibility()).toBe(false);
  });

  it("is modal again after it reconnects", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(<qui-dialog open>Body</qui-dialog>);
    const spy = spyOnEvent("openchange");
    const parent = root.parentElement;

    root.remove();
    parent?.append(root);
    await waitForChanges();

    expect(queryDialog(root).matches(":modal")).toBe(true);
    expect(spy).toHaveReceivedEventTimes(0);
  });

  it("ignores the cancel event of a slotted file input", async () => {
    const { root, spyOnEvent } = await render(
      <qui-dialog defaultOpen>
        <input type="file" />
      </qui-dialog>,
    );
    const spy = spyOnEvent("dialogcancel");

    queryHost(root, "input").dispatchEvent(new Event("cancel", { bubbles: true }));

    expect(spy).toHaveReceivedEventTimes(0);
    expect(queryDialog(root).open).toBe(true);
  });

  it("lets Escape close a dialog above one that ignores it", async () => {
    const { root } = await render(
      <qui-dialog defaultOpen closeOnEscape={false}>
        <qui-dialog class="inner">
          <button>Inner</button>
        </qui-dialog>
      </qui-dialog>,
    );
    const inner = queryHost<HTMLQuiDialogElement>(root, ".inner");
    await inner.show();

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => inner.isDialogOpen()).toBe(false);
    expect(queryDialog(root).open).toBe(true);
  });

  it("closes on an outside click when only Escape is disabled", async () => {
    const { root } = await render(
      <qui-dialog defaultOpen closeOnEscape={false}>
        Body
      </qui-dialog>,
    );

    await userEvent.keyboard("{Escape}");
    await userEvent.keyboard("{Escape}");
    expect(queryDialog(root).open).toBe(true);

    await userEvent.click(document.documentElement, { position: { x: 2, y: 2 } });
    await expect.poll(() => queryDialog(root).open).toBe(false);
  });
});

function setDialogColors(host: HTMLElement): void {
  host.style.setProperty("--qui-dialog-surface-color", "rgb(1, 2, 3)");
  host.style.setProperty("--qui-dialog-text-color", "rgb(4, 5, 6)");
  host.style.setProperty("--qui-dialog-title-color", "rgb(7, 8, 9)");
  host.style.setProperty("--qui-dialog-description-color", "rgb(10, 11, 12)");
  host.style.setProperty("--qui-dialog-backdrop-color", "rgb(13, 14, 15)");
  host.style.setProperty("--qui-dialog-action-color", "rgb(16, 17, 18)");
}

describe("qui-dialog colors", () => {
  it("applies surface, title, and description color custom properties", async () => {
    const { root } = await render(
      <qui-dialog open>
        <qui-dialog-trigger slot="trigger">Open</qui-dialog-trigger>
        <qui-dialog-title>Title</qui-dialog-title>
        <qui-dialog-description>Description</qui-dialog-description>
      </qui-dialog>,
    );
    const triggerHost = queryHost(root, "qui-dialog-trigger");
    const titleHost = queryHost(root, "qui-dialog-title");
    const descriptionHost = queryHost(root, "qui-dialog-description");
    const dialog = queryDialog(root);
    const trigger = queryPartIn(triggerHost, "trigger");
    const surface = queryPartIn(root, "content");
    const title = queryPartIn(titleHost, "title");
    const description = queryPartIn(descriptionHost, "description");

    setDialogColors(root);

    expect(getComputedStyle(surface).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(surface).color).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(title).color).toBe("rgb(7, 8, 9)");
    expect(getComputedStyle(description).color).toBe("rgb(10, 11, 12)");
    expect(getComputedStyle(dialog, "::backdrop").backgroundColor).toBe("rgb(13, 14, 15)");
    expect(getComputedStyle(trigger).color).toBe("rgb(16, 17, 18)");
  });
});
