import { describe, expect, getComponentSpies, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import { expectLinked } from "../../../tests/test-utils/aria";
import { queryHost, queryPartIn } from "../../../tests/test-utils/component";
import { expectFocusedDeep, pressKey } from "../../../tests/test-utils/interactions";

interface AccordionItemParts {
  triggerHost: HTMLElement;
  trigger: HTMLButtonElement;
  contentHost: HTMLElement;
  content: HTMLDivElement;
}

function itemParts(item: Element): AccordionItemParts {
  const triggerHost = queryHost(item, "qui-accordion-trigger");
  const contentHost = queryHost(item, "qui-accordion-content");
  return {
    triggerHost,
    trigger: queryPartIn<HTMLButtonElement>(triggerHost, "trigger"),
    contentHost,
    content: queryPartIn<HTMLDivElement>(contentHost, "content"),
  };
}

function items(root: HTMLElement): AccordionItemParts[] {
  return [...root.querySelectorAll("qui-accordion-item")].map((item) => itemParts(item));
}

function expectItemLinked(item: AccordionItemParts): void {
  expectLinked(item.trigger, item.contentHost, "controls");
  expectLinked(item.content, item.triggerHost, "labelledby");
}

function renderCount(element: HTMLElement): number {
  return getComponentSpies(element)?.lifecycle.render?.mock.calls.length ?? 0;
}

describe("qui-accordion", () => {
  it("renders triggers at the page's heading level and keeps them working when it changes", async () => {
    const { root, setProps, waitForChanges } = await render(
      <qui-accordion heading-level="2">
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const heading = () => items(root)[0].trigger.parentElement?.localName;
    expect(heading()).toBe("h2");

    await setProps({ headingLevel: 4 });
    await waitForChanges();
    expect(heading()).toBe("h4");
    const [item] = items(root);
    item.trigger.click();
    await waitForChanges();
    expect(item.trigger).toHaveAttribute("aria-expanded", "true");
    expectItemLinked(item);

    await setProps({ headingLevel: 7 });
    await waitForChanges();
    expect(heading()).toBe("h3");
  });

  it("expands an item and emits the new values", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="two">
          <qui-accordion-trigger>Two</qui-accordion-trigger>
          <qui-accordion-content>Two content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const spy = spyOnEvent("accordionchange");
    const parts = items(root);

    parts[1].trigger.click();
    await waitForChanges();

    expect(spy).toHaveReceivedEventDetail({ value: ["two"] });
    expect(parts[1].trigger).toHaveAttribute("aria-expanded", "true");
    expect(parts[1].content.inert).toBe(false);
    expect(parts[1].content).not.toHaveAttribute("inert");

    parts[0].trigger.click();
    await waitForChanges();
    expect(parts[0].trigger).toHaveAttribute("aria-expanded", "true");
    expect(parts[1].trigger).toHaveAttribute("aria-expanded", "false");
    expectItemLinked(parts[0]);
  });

  it("links triggers and content through element reflection", async () => {
    const { root, waitForChanges } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="two">
          <qui-accordion-trigger>Two</qui-accordion-trigger>
          <qui-accordion-content>Two content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );

    await waitForChanges();

    for (const item of items(root)) {
      expectItemLinked(item);
    }
  });

  it("keeps multiple items open", async () => {
    const { root, waitForChanges } = await render(
      <qui-accordion multiple defaultValue={["one"]}>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="two">
          <qui-accordion-trigger>Two</qui-accordion-trigger>
          <qui-accordion-content>Two content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const parts = items(root);

    parts[1].trigger.click();
    await waitForChanges();

    expect(parts[0].trigger).toHaveAttribute("aria-expanded", "true");
    expect(parts[1].trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("collapses the active item when collapsible", async () => {
    const { root, waitForChanges } = await render(
      <qui-accordion collapsible defaultValue={["one"]}>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const parts = items(root);

    parts[0].trigger.click();
    await waitForChanges();

    expect(parts[0].trigger).toHaveAttribute("aria-expanded", "false");
    expect(parts[0].content.inert).toBe(true);
  });

  it("ignores clicks on a disabled item", async () => {
    const { root, spyOnEvent, waitForChanges } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="two" disabled>
          <qui-accordion-trigger>Two</qui-accordion-trigger>
          <qui-accordion-content>Two content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const spy = spyOnEvent("accordionchange");
    const parts = items(root);

    await waitForChanges();

    expect(parts[1].trigger.disabled).toBe(true);
    expect(parts[1].trigger.disabled).toBe(true);

    parts[1].trigger.click();
    await waitForChanges();

    expect(spy).toHaveReceivedEventTimes(0);
    expect(parts[1].trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("updates a trigger when its item becomes disabled", async () => {
    const { root, waitForChanges } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const item = root.querySelector("qui-accordion-item") as HTMLElement & { disabled: boolean };
    const [{ trigger }] = items(root);

    expect(trigger.disabled).toBe(false);

    item.disabled = true;
    await waitForChanges();

    expect(trigger.disabled).toBe(true);
  });

  it("moves focus with arrow, Home, and End keyboard navigation", async () => {
    const { root, waitForChanges } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="two">
          <qui-accordion-trigger>Two</qui-accordion-trigger>
          <qui-accordion-content>Two content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="three">
          <qui-accordion-trigger>Three</qui-accordion-trigger>
          <qui-accordion-content>Three content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const buttons = items(root).map((item) => item.trigger);

    buttons[0].focus();
    pressKey(buttons[0], "ArrowDown");
    await waitForChanges();
    expectFocusedDeep(buttons[1]);

    pressKey(buttons[1], "End");
    await waitForChanges();
    expectFocusedDeep(buttons[2]);

    pressKey(buttons[2], "Home");
    await waitForChanges();
    expectFocusedDeep(buttons[0]);
  });
});

describe("qui-accordion prop updates", () => {
  it("updates children when a context-only prop changes", async () => {
    const { root, waitForChanges } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="two">
          <qui-accordion-trigger>Two</qui-accordion-trigger>
          <qui-accordion-content>Two content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const host = root as HTMLElement & { multiple: boolean };
    const parts = items(root);

    host.multiple = true;
    await waitForChanges();
    parts[0].trigger.click();
    await waitForChanges();
    parts[1].trigger.click();
    await waitForChanges();

    expect(parts[0].trigger).toHaveAttribute("aria-expanded", "true");
    expect(parts[1].trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("skips the root for every context-only prop", async () => {
    const { setProps, spies } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
      {
        spyOn: {
          components: {
            "qui-accordion": { lifecycle: ["render"] },
          },
        },
      },
    );
    const rootRenders = (): number => spies?.lifecycle.render?.mock.calls.length ?? 0;
    const baseline = rootRenders();

    await setProps({ multiple: true });
    await setProps({ collapsible: true });
    await setProps({ value: ["one"] });
    await setProps({ disabled: true });

    expect(rootRenders()).toBe(baseline);
  });

  it("skips the root when a context-only prop changes", async () => {
    const { setProps, spies } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
      {
        spyOn: {
          components: {
            "qui-accordion": { lifecycle: ["render"] },
          },
        },
      },
    );
    const rootRenders = (): number => spies?.lifecycle.render?.mock.calls.length ?? 0;
    const baseline = rootRenders();

    await setProps({ multiple: true });

    expect(rootRenders()).toBe(baseline);
  });
});

describe("qui-accordion render scoping", () => {
  it("skips the root and unaffected items when one item toggles", async () => {
    const { root, spies, waitForChanges } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="two">
          <qui-accordion-trigger>Two</qui-accordion-trigger>
          <qui-accordion-content>Two content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="three">
          <qui-accordion-trigger>Three</qui-accordion-trigger>
          <qui-accordion-content>Three content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
      {
        spyOn: {
          components: {
            "qui-accordion": { lifecycle: ["render"] },
            "qui-accordion-item": { lifecycle: ["render"] },
            "qui-accordion-trigger": { lifecycle: ["render"] },
            "qui-accordion-content": { lifecycle: ["render"] },
          },
        },
      },
    );
    const parts = items(root);
    const itemHosts = [...root.querySelectorAll<HTMLElement>("qui-accordion-item")];
    const triggerHosts = [...root.querySelectorAll<HTMLElement>("qui-accordion-trigger")];
    const contentHosts = [...root.querySelectorAll<HTMLElement>("qui-accordion-content")];
    const rootRenders = (): number => spies?.lifecycle.render?.mock.calls.length ?? 0;
    const baselineRoot = rootRenders();
    const baselineItems = itemHosts.map((host) => renderCount(host));
    const baselineTriggers = triggerHosts.map((host) => renderCount(host));
    const baselineContents = contentHosts.map((host) => renderCount(host));

    parts[1].trigger.click();
    await waitForChanges();

    expect(rootRenders()).toBe(baselineRoot);
    const itemDeltas = itemHosts.map(
      (host, index) => renderCount(host) - (baselineItems[index] ?? 0),
    );
    const triggerDeltas = triggerHosts.map(
      (host, index) => renderCount(host) - (baselineTriggers[index] ?? 0),
    );
    const contentDeltas = contentHosts.map(
      (host, index) => renderCount(host) - (baselineContents[index] ?? 0),
    );
    expect(itemDeltas[0]).toBe(0);
    expect(itemDeltas[1]).toBeGreaterThan(0);
    expect(itemDeltas[2]).toBe(0);
    expect(triggerDeltas[0]).toBe(0);
    expect(triggerDeltas[1]).toBeGreaterThan(0);
    expect(triggerDeltas[2]).toBe(0);
    expect(contentDeltas[0]).toBe(0);
    expect(contentDeltas[1]).toBeGreaterThan(0);
    expect(contentDeltas[2]).toBe(0);
  });

  it("updates aria links when a trigger registers after the content", async () => {
    const { root, waitForChanges } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-content>One content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const itemHost = queryHost(root, "qui-accordion-item");
    const contentHost = queryHost(itemHost, "qui-accordion-content");
    const triggerHost = document.createElement("qui-accordion-trigger");
    triggerHost.textContent = "One";
    itemHost.prepend(triggerHost);

    await waitForChanges();

    const trigger = queryPartIn<HTMLButtonElement>(triggerHost, "trigger");
    const content = queryPartIn<HTMLDivElement>(contentHost, "content");
    expectLinked(trigger, contentHost, "controls");
    expectLinked(content, triggerHost, "labelledby");
  });
});

function setAccordionColors(host: HTMLElement): void {
  host.style.setProperty("--qui-accordion-container-color", "rgb(1, 2, 3)");
  host.style.setProperty("--qui-accordion-trigger-color", "rgb(7, 8, 9)");
  host.style.setProperty("--qui-accordion-indicator-color", "rgb(10, 11, 12)");
  host.style.setProperty("--qui-accordion-content-text-color", "rgb(13, 14, 15)");
}

describe("qui-accordion colors", () => {
  it("applies container, trigger, indicator, and content color custom properties", async () => {
    const { root } = await render(
      <qui-accordion defaultValue={["one"]}>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>Content</qui-accordion-content>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const accordionHost = root;
    const itemHost = queryHost(root, "qui-accordion-item");
    const triggerHost = queryHost(root, "qui-accordion-trigger");
    const contentHost = queryHost(root, "qui-accordion-content");
    const item = queryPartIn(itemHost, "item");
    const trigger = queryPartIn<HTMLButtonElement>(triggerHost, "trigger");
    const indicator = queryPartIn(triggerHost, "indicator");
    const content = queryPartIn(contentHost, "content");
    trigger.style.setProperty("transition", "none", "important");

    setAccordionColors(accordionHost);

    expect(getComputedStyle(item).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(trigger).color).toBe("rgb(7, 8, 9)");
    expect(getComputedStyle(indicator).color).toBe("rgb(10, 11, 12)");
    expect(getComputedStyle(content).color).toBe("rgb(13, 14, 15)");
  });
});

function hoverFill(trigger: HTMLElement): CSSStyleDeclaration {
  return getComputedStyle(trigger, "::before");
}

describe("qui-accordion shape", () => {
  it("rounds the open item and widens the seams around it", async () => {
    const { root, waitForChanges } = await render(
      <qui-accordion>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
        </qui-accordion-item>
        <qui-accordion-item value="two">
          <qui-accordion-trigger>Two</qui-accordion-trigger>
        </qui-accordion-item>
        <qui-accordion-item value="three">
          <qui-accordion-trigger>Three</qui-accordion-trigger>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const [first, second, third] = [...root.querySelectorAll("qui-accordion-item")].map((host) => {
      const item = queryPartIn(host, "item");
      item.style.setProperty("transition", "none", "important");
      return item;
    });
    await expect.poll(() => getComputedStyle(first).borderRadius).toBe("12px 12px 3px 3px");
    expect(getComputedStyle(second).borderRadius).toBe("3px");
    expect(getComputedStyle(third).borderRadius).toBe("3px 3px 12px 12px");

    queryPartIn<HTMLButtonElement>(
      queryHost(root, "qui-accordion-item:nth-child(2) qui-accordion-trigger"),
      "trigger",
    ).click();
    await waitForChanges();

    expect(getComputedStyle(second).borderRadius).toBe("16px");
    const gap = second.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
    expect(gap).toBeCloseTo(5);
  });

  it("fills the whole open item on trigger hover, but not disabled items", async () => {
    const { root } = await render(
      <qui-accordion defaultValue={["one"]}>
        <qui-accordion-item value="one">
          <qui-accordion-trigger>One</qui-accordion-trigger>
          <qui-accordion-content>Content</qui-accordion-content>
        </qui-accordion-item>
        <qui-accordion-item value="two" disabled>
          <qui-accordion-trigger>Two</qui-accordion-trigger>
        </qui-accordion-item>
      </qui-accordion>,
    );
    const [enabled, disabled] = [...root.querySelectorAll("qui-accordion-trigger")].map((host) =>
      queryPartIn(host, "trigger"),
    );

    await userEvent.hover(enabled);
    await expect.poll(() => hoverFill(enabled).opacity).toBe("1");
    const item = queryPartIn(queryHost(root, "qui-accordion-item"), "item");
    expect(item.offsetHeight).toBeGreaterThan(enabled.offsetHeight);
    expect(Number.parseFloat(hoverFill(enabled).height)).toBeCloseTo(item.offsetHeight, 0);

    await userEvent.hover(queryHost(root, "qui-accordion-content"));
    await expect.poll(() => hoverFill(enabled).opacity).toBe("0");

    await userEvent.hover(disabled, { force: true });
    await expect.poll(() => hoverFill(enabled).opacity).toBe("0");
    expect(hoverFill(disabled).opacity).toBe("0");
    await userEvent.unhover(disabled, { force: true });
  });
});
