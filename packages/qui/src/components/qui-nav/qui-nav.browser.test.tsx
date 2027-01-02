import { describe, expect, h, it, render } from "@stencil/vitest";
import { page, userEvent } from "vitest/browser";

import {
  queryControl,
  queryHost,
  queryPartIn,
  resolveHost,
} from "../../../tests/test-utils/component";
import { isDeepActiveElement } from "../../../tests/test-utils/shadow";

async function mount() {
  const { root } = await render(
    <div>
      <qui-nav accessibleLabel="Pages">
        <a href="#home" aria-current="page">
          Home
        </a>
        <a href="#guide" aria-current="false">
          Guide
        </a>
        <qui-nav-group id="closed">
          <span slot="label">More</span>
          <a href="#more">More link</a>
        </qui-nav-group>
        <qui-nav-group id="current">
          <span slot="label">Forms</span>
          <a href="#input" aria-current="page">
            Input
          </a>
        </qui-nav-group>
      </qui-nav>
    </div>,
  );
  return {
    root,
    details: (id: string) => queryControl<HTMLDetailsElement>(queryHost(root, `#${id}`), "details"),
    background: (href: string) =>
      getComputedStyle(queryHost(root, `[href="${href}"]`)).backgroundColor,
  };
}

describe("qui-nav", () => {
  it("is a named landmark of plain links", async () => {
    await mount();

    await expect.element(page.getByRole("navigation", { name: "Pages" })).toBeInTheDocument();
    await expect.element(page.getByRole("link", { name: "Home" })).toBeInTheDocument();
  });

  it("fills only the current link", async () => {
    const { background } = await mount();

    const clear = "rgba(0, 0, 0, 0)";
    await expect.poll(() => background("#home")).not.toBe(clear);
    expect(background("#input")).toBe(background("#home"));
    expect(background("#guide")).toBe(clear);
  });

  it("keeps its look under a CSS reset and page link styles", async () => {
    const { root } = await mount();
    const style = document.createElement("style");
    style.textContent =
      "* { padding: 0; border-radius: 0; font: inherit; } a { color: rgb(255 0 0); text-decoration: underline; }";
    document.head.append(style);

    const link = getComputedStyle(queryHost(root, '[href="#guide"]'));
    await expect.poll(() => link.color).not.toBe("rgb(255, 0, 0)");
    expect(link.textDecorationLine).toBe("none");
    expect(link.paddingInlineStart).toBe("12px");
    expect(link.borderStartStartRadius).toBe("9px");
    const current = getComputedStyle(queryHost(root, '[href="#home"]'));
    expect(current.borderStartStartRadius).toBe("20px");
    expect(current.fontWeight).toBe("500");
    style.remove();
  });

  it("opens the group with the current link, and others on demand", async () => {
    const { details } = await mount();
    expect(details("current").open).toBe(true);
    expect(details("closed").open).toBe(false);

    const summary = details("closed").querySelector("summary");
    summary?.focus();
    await userEvent.keyboard("{Enter}");

    expect(details("closed").open).toBe(true);
  });

  it("scrolls a row that does not fit", async () => {
    const { root } = await render(
      <div style={{ width: "160px" }}>
        <qui-nav orientation="horizontal">
          <a href="#1">A long first link</a>
          <a href="#2">A long second link</a>
        </qui-nav>
      </div>,
    );
    const nav = queryControl<HTMLElement>(queryHost(root, "qui-nav"), "nav");

    await expect.poll(() => nav.scrollWidth).toBeGreaterThan(nav.clientWidth);
    expect(nav.getBoundingClientRect().width).toBe(168);
  });
});

async function mountRow() {
  const { root } = await render(
    <div>
      <qui-nav accessibleLabel="Site" orientation="horizontal">
        <a href="#home">Home</a>
        <qui-nav-group id="products">
          <span slot="label">Products</span>
          <div style={{ width: "300px" }}>
            <qui-nav-item>
              <a href="#mixer" aria-current="page">
                Mixer
              </a>
            </qui-nav-item>
            <input aria-label="Search" />
            <qui-nav-group id="nested" defaultOpen>
              <span slot="label">More</span>
              <a href="#deep">Deep</a>
            </qui-nav-group>
          </div>
        </qui-nav-group>
        <qui-nav-group id="empty">
          <span slot="label">Other</span>
          <a href="#other">Other</a>
        </qui-nav-group>
      </qui-nav>
      <button id="after" type="button" style={{ marginInlineStart: "400px" }}>
        After
      </button>
    </div>,
  );
  const group = queryHost(root, "#products");
  const panel = queryControl<HTMLElement>(group, "[popover]");
  return {
    root,
    group,
    panel,
    button: queryControl<HTMLButtonElement>(group, "button"),
    isOpen: () => panel.matches(":popover-open"),
  };
}

describe("qui-nav-group in a row", () => {
  it("opens a panel under its button and closes it again", async () => {
    const { button, isOpen, panel } = await mountRow();

    await userEvent.click(button);
    expect(isOpen()).toBe(true);
    const trigger = button.getBoundingClientRect();
    expect(Math.round(panel.getBoundingClientRect().top - trigger.bottom)).toBe(4);

    await userEvent.click(button);
    expect(isOpen()).toBe(false);
  });

  it("returns focus on Escape", async () => {
    const { button, isOpen, root } = await mountRow();
    button.focus();
    await userEvent.keyboard("{Enter}");
    queryHost<HTMLInputElement>(root, "input").focus();

    await userEvent.keyboard("{Escape}");

    expect(isOpen()).toBe(false);
    expect(isDeepActiveElement(button)).toBe(true);
  });

  it("stays open for other controls and closes after a link", async () => {
    const { button, isOpen, root } = await mountRow();
    await userEvent.click(button);

    await userEvent.fill(queryHost(root, "input"), "adc");
    expect(isOpen()).toBe(true);

    await userEvent.click(queryHost(root, '[href="#mixer"]'));
    expect(isOpen()).toBe(false);
  });

  it("closes when focus leaves it", async () => {
    const { button, isOpen, root } = await mountRow();
    await userEvent.click(button);
    queryHost<HTMLInputElement>(root, "input").focus();

    queryHost<HTMLButtonElement>(root, "#after").focus();

    expect(isOpen()).toBe(false);
  });

  it("styles wrapped links and opens nested groups in place", async () => {
    const { button, isOpen, root } = await mountRow();
    await userEvent.click(button);

    const link = getComputedStyle(queryHost(root, '[href="#mixer"]'));
    await expect.poll(() => link.paddingInlineStart).toBe("12px");
    expect(link.borderStartStartRadius).toBe("20px");
    const nested = queryHost(root, "#nested");
    expect(queryControl<HTMLDetailsElement>(nested, "details").open).toBe(true);

    await userEvent.click(queryControl(nested, "summary"));
    expect(queryControl<HTMLDetailsElement>(nested, "details").open).toBe(false);
    expect(isOpen()).toBe(true);
  });

  it("marks the closed group that holds the current link", async () => {
    const { button, root } = await mountRow();
    const other = queryControl(queryHost(root, "#empty"), "button");

    await expect.poll(() => getComputedStyle(button).fontWeight).toBe("500");
    expect(getComputedStyle(other).fontWeight).toBe("400");

    queryHost(root, '[href="#mixer"]').removeAttribute("aria-current");
    queryHost(root, '[href="#other"]').setAttribute("aria-current", "page");
    await expect.poll(() => getComputedStyle(other).fontWeight).toBe("500");
    expect(getComputedStyle(button).fontWeight).toBe("400");
  });

  it("becomes a section when the nav turns vertical", async () => {
    const { group, root } = await mountRow();

    queryHost<HTMLQuiNavElement>(root, "qui-nav").orientation = "vertical";

    await expect.poll(() => group.shadowRoot?.querySelector("details")).not.toBeNull();
    expect(group.shadowRoot?.querySelector("[popover]")).toBeNull();
  });
});

async function mountOverflow(overflow: "partial" | "all", width = "220px") {
  const { root } = await render(
    <div>
      <div id="wrap" style={{ width }}>
        <qui-nav accessibleLabel="Site" orientation="horizontal" overflow={overflow}>
          <qui-button slot="trigger" variant="text" iconOnly accessibleLabel="More links">
            ⋯
          </qui-button>
          <a id="home" href="#home">
            Home
          </a>
          <a id="guides" href="#guides">
            Guides
          </a>
          <qui-nav-group id="products">
            <span slot="label">Products</span>
            <a href="#mixer" aria-current="page">
              Mixer
            </a>
          </qui-nav-group>
        </qui-nav>
      </div>
    </div>,
  );
  const nav = resolveHost<HTMLQuiNavElement>(root, "qui-nav");
  const popover = queryPartIn(nav, "popover");
  const triggerBtn = queryControl<HTMLButtonElement>(queryHost(nav, "[slot=trigger]"), "button");
  const group = queryHost(nav, "#products");
  return { root, wrap: queryHost(root, "#wrap"), nav, popover, triggerBtn, group };
}

describe("qui-nav overflow", () => {
  it("morphs overflowed groups into openable sections and closes popover on link click", async () => {
    const { wrap, popover, triggerBtn, group } = await mountOverflow("partial", "220px");

    await expect.poll(() => group.getAttribute("slot")).toBe("overflow");
    // In overflow, the group renders as a <details> section instead of a floating panel.
    await expect.poll(() => group.shadowRoot?.querySelector("details")).not.toBeNull();
    expect(group.shadowRoot?.querySelector("[popover]")).toBeNull();

    await userEvent.click(triggerBtn);
    await expect.poll(() => popover.matches(":popover-open")).toBe(true);
    // Current link inside the overflowed group stays styled and auto-opened.
    expect(queryControl<HTMLDetailsElement>(group, "details").open).toBe(true);
    expect(getComputedStyle(queryHost(group, '[href="#mixer"]')).fontWeight).toBe("500");

    await userEvent.click(queryHost(group, '[href="#mixer"]'));
    expect(popover.matches(":popover-open")).toBe(false);

    // Widening returns the group inline as a floating panel again.
    wrap.style.width = "600px";
    await expect.poll(() => group.getAttribute("slot")).toBeNull();
    await expect.poll(() => group.shadowRoot?.querySelector("[popover]")).not.toBeNull();
  });

  it("collapses all links in all mode and restores slots when switched back to scroll", async () => {
    const { nav, wrap, popover, triggerBtn, group } = await mountOverflow("all", "220px");

    await expect.poll(() => queryHost(nav, "#home").getAttribute("slot")).toBe("overflow");
    expect(queryHost(nav, "#guides").getAttribute("slot")).toBe("overflow");
    expect(group.getAttribute("slot")).toBe("overflow");

    await userEvent.click(triggerBtn);
    await expect.poll(() => popover.matches(":popover-open")).toBe(true);
    const homeStyle = getComputedStyle(queryHost(nav, "#home"));
    expect(homeStyle.textDecorationLine).toBe("none");

    nav.overflow = "scroll";
    await expect.poll(() => queryHost(nav, "#home").getAttribute("slot")).toBeNull();
    expect(group.getAttribute("slot")).toBeNull();
    wrap.style.width = "600px";
    await expect.poll(() => group.shadowRoot?.querySelector("[popover]")).not.toBeNull();
  });
});
