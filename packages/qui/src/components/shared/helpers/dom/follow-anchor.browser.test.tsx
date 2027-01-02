import { describe, expect, h, it, render } from "@stencil/vitest";
import { afterEach, beforeEach, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { queryHost, queryPartIn, resolveHost } from "../../../../../tests/test-utils/component";

/** The panel's box, once it is in place. */
async function placed(panel: HTMLElement): Promise<DOMRect> {
  await expect.poll(() => panel.matches(":popover-open")).toBe(true);
  await expect.poll(() => panel.style.top !== "" && panel.style.opacity === "").toBe(true);
  return panel.getBoundingClientRect();
}

function panelOf(root: HTMLElement): HTMLElement {
  return queryPartIn(resolveHost(root, "qui-popover"), "content");
}

function anchorBox(root: HTMLElement): DOMRect {
  return queryHost(root, "button").getBoundingClientRect();
}

describe("popups in browsers without CSS anchor positioning", () => {
  beforeEach(() => {
    const supports = CSS.supports.bind(CSS);
    vi.spyOn(CSS, "supports").mockImplementation((property: string, value?: string) => {
      if (property === "position-anchor") {
        return false;
      }
      return value === undefined ? supports(property) : supports(property, value);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("honours placement, offset and sameWidth", async () => {
    const { root } = await render(
      <div style={{ paddingTop: "300px" }}>
        <button type="button" style={{ width: "200px" }}>
          Anchor
        </button>
        <qui-popover placement="top-start" offset="lg" sameWidth open>
          Content
        </qui-popover>
      </div>,
    );
    const panel = panelOf(root);
    await placed(panel);

    await expect
      .poll(() => Math.round(panel.getBoundingClientRect().bottom))
      .toBe(Math.round(anchorBox(root).top - 16));
    expect(Math.round(panel.getBoundingClientRect().width)).toBe(200);
  });

  it("flips when the preferred side is too small, unless told not to", async () => {
    const { root, setProps } = await render(
      <qui-popover open>
        <div style={{ height: "120px" }}>Content</div>
      </qui-popover>,
    );
    const anchor = document.createElement("button");
    anchor.style.cssText = "position: fixed; bottom: 60px; left: 20px";
    document.body.append(anchor);
    const panel = panelOf(root);

    await setProps({ anchor });
    await placed(panel);
    await expect
      .poll(() => panel.getBoundingClientRect().bottom)
      .toBeLessThanOrEqual(anchor.getBoundingClientRect().top);

    await setProps({ open: false });
    await setProps({ noFlip: true, open: true });
    await placed(panel);
    await expect
      .poll(() => panel.getBoundingClientRect().top)
      .toBeGreaterThanOrEqual(anchor.getBoundingClientRect().bottom);
    expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
    anchor.remove();
  });

  it("shrinks and slides a panel that is too large", async () => {
    const { root } = await render(
      <div style={{ position: "fixed", top: "80px", left: "100px" }}>
        <button type="button">Anchor</button>
        <qui-popover open>
          <div style={{ minHeight: "3000px", width: `${window.innerWidth - 60}px` }}>Content</div>
        </qui-popover>
      </div>,
    );
    const panel = panelOf(root);
    await placed(panel);

    await expect
      .poll(() => panel.getBoundingClientRect().bottom)
      .toBeLessThanOrEqual(window.innerHeight);
    const box = panel.getBoundingClientRect();
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(window.innerWidth);
    expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
  });

  it("follows the anchor when a section scrolls, and stops when closed", async () => {
    const { root, waitForChanges } = await render(
      <div style={{ height: "200px", overflow: "auto" }}>
        <button type="button" style={{ marginTop: "100px" }}>
          Anchor
        </button>
        <qui-popover open>Content</qui-popover>
        <div style={{ height: "1000px" }} />
      </div>,
    );
    const panel = panelOf(root);
    const before = await placed(panel);

    root.scrollTop = 50;
    await expect
      .poll(() => Math.round(panel.getBoundingClientRect().top))
      .toBe(Math.round(before.top - 50));

    resolveHost<HTMLQuiPopoverElement>(root, "qui-popover").open = false;
    await waitForChanges();
    expect(panel.matches(":popover-open")).toBe(false);
  });

  it("places inline-side popovers beside the anchor and mirrors in RTL", async () => {
    const { root, waitForChanges } = await render(
      <div style={{ position: "fixed", top: "200px", left: "200px" }}>
        <button type="button" style={{ width: "40px", height: "40px" }}>
          Anchor
        </button>
        <qui-popover placement="end-end" open>
          <div style={{ width: "120px", height: "80px" }}>Content</div>
        </qui-popover>
      </div>,
    );
    const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
    const panel = panelOf(root);
    await placed(panel);

    await expect
      .poll(() => Math.round(panel.getBoundingClientRect().left))
      .toBe(Math.round(anchorBox(root).right + 4));
    expect(Math.round(panel.getBoundingClientRect().bottom)).toBe(
      Math.round(anchorBox(root).bottom),
    );

    root.setAttribute("dir", "rtl");
    popover.open = false;
    await waitForChanges();
    popover.open = true;
    await waitForChanges();
    await placed(panel);

    await expect
      .poll(() => Math.round(panel.getBoundingClientRect().right))
      .toBe(Math.round(anchorBox(root).left - 4));
  });

  it("aligns to the right in right-to-left sections", async () => {
    const { root } = await render(
      <div dir="rtl" style={{ position: "fixed", top: "20px", left: "300px" }}>
        <button type="button">Anchor</button>
        <qui-popover open>
          <div style={{ width: "200px" }}>Content</div>
        </qui-popover>
      </div>,
    );
    const panel = panelOf(root);
    await placed(panel);

    await expect
      .poll(() => Math.round(panel.getBoundingClientRect().right))
      .toBe(Math.round(anchorBox(root).right));
  });

  it("keeps focus on autofocus content", async () => {
    const { root, waitForChanges } = await render(
      <div>
        <button type="button">Anchor</button>
        <qui-popover>
          <button type="button" autofocus>
            Inside
          </button>
        </qui-popover>
      </div>,
    );
    resolveHost<HTMLQuiPopoverElement>(root, "qui-popover").open = true;
    await waitForChanges();
    await placed(panelOf(root));

    expect(document.activeElement).toBe(root.querySelector("[autofocus]"));
  });

  it("places a menu below its trigger", async () => {
    const { root } = await render(
      <qui-menu>
        <button slot="trigger" type="button">
          Actions
        </button>
        <qui-menu-item>Edit</qui-menu-item>
      </qui-menu>,
    );
    const menu = queryPartIn(root, "menu");

    await userEvent.click(queryHost(root, "button"));
    await placed(menu);

    await expect
      .poll(() => Math.round(menu.getBoundingClientRect().top))
      .toBe(Math.round(anchorBox(root).bottom + 4));
  });

  it("places the panel of a nav group below its button", async () => {
    const { root } = await render(
      <qui-nav orientation="horizontal">
        <qui-nav-group>
          <span slot="label">More</span>
          <qui-nav-item>
            <a href="#about">About</a>
          </qui-nav-item>
        </qui-nav-group>
      </qui-nav>,
    );
    const group = resolveHost(root, "qui-nav-group");
    await expect.poll(() => group.shadowRoot?.querySelector("button")).not.toBeNull();
    const button = queryPartIn(group, "summary");

    await userEvent.click(button);
    const panel = queryPartIn(group, "links");
    await placed(panel);

    await expect
      .poll(() => Math.round(panel.getBoundingClientRect().top))
      .toBe(Math.round(button.getBoundingClientRect().bottom + 4));
  });
});

it("leaves the position to browsers with CSS anchor positioning", async () => {
  const { root } = await render(
    <div>
      <button type="button">Anchor</button>
      <qui-popover open>Content</qui-popover>
    </div>,
  );
  const panel = panelOf(root);
  await expect.poll(() => panel.matches(":popover-open")).toBe(true);
  expect(CSS.supports("position-anchor", "normal")).toBe(true);
  expect(panel.style.top).toBe("");
});
