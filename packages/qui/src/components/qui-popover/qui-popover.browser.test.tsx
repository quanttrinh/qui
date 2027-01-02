import { describe, expect, h, it, render } from "@stencil/vitest";
import { vi } from "vitest";

import { queryPartIn, resolveHost } from "../../../tests/test-utils/component";

function anchorIn(root: Element): HTMLButtonElement {
  const anchor = root.querySelector("button");
  if (!(anchor instanceof HTMLButtonElement)) {
    throw new TypeError("Expected a button anchor");
  }
  return anchor;
}

describe("qui-popover", () => {
  it("shows next to its sibling anchor and dismisses on Escape", async () => {
    const { root, waitForChanges } = await render(
      <div>
        <button type="button">Anchor</button>
        <qui-popover>Popover content</qui-popover>
      </div>,
    );
    const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
    const panel = queryPartIn(popover, "content");
    const dismissed: unknown[] = [];
    popover.addEventListener("dismiss", (event) => dismissed.push(event.detail));

    popover.open = true;
    await waitForChanges();
    await vi.waitFor(() => {
      expect(panel.matches(":popover-open")).toBe(true);
      const anchorRect = anchorIn(root).getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      expect(Math.round(panelRect.top)).toBe(Math.round(anchorRect.bottom + 4));
      expect(Math.round(panelRect.left)).toBe(Math.round(anchorRect.left));
    });

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await waitForChanges();

    expect(dismissed).toEqual([{ reason: "escape" }]);

    popover.open = false;
    await waitForChanges();
    expect(panel.matches(":popover-open")).toBe(false);
  });

  it("accepts an explicit anchor element", async () => {
    const { root, waitForChanges } = await render(
      <div>
        <button type="button">Anchor</button>
        <section>
          <qui-popover>Popover content</qui-popover>
        </section>
      </div>,
    );
    const anchor = root.querySelector("button");
    const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
    const panel = queryPartIn(popover, "content");
    if (!(anchor instanceof HTMLButtonElement)) {
      throw new TypeError("Expected a button anchor");
    }

    popover.anchor = anchor;
    popover.open = true;
    await waitForChanges();
    await vi.waitFor(() => {
      expect(panel.matches(":popover-open")).toBe(true);
      expect(Math.round(panel.getBoundingClientRect().top)).toBe(
        Math.round(anchor.getBoundingClientRect().bottom + 4),
      );
    });
  });

  it("dismisses when the pointer goes outside", async () => {
    const { root, waitForChanges } = await render(
      <div>
        <button type="button">Anchor</button>
        <qui-popover>Popover content</qui-popover>
      </div>,
    );
    const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
    const dismissed: unknown[] = [];
    popover.addEventListener("dismiss", (event) => dismissed.push(event.detail));

    popover.open = true;
    await waitForChanges();
    document.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await waitForChanges();

    expect(dismissed).toEqual([{ reason: "outside" }]);
  });
});

describe("qui-popover placement", () => {
  it("honours placement, offset, and sameWidth", async () => {
    const { root, waitForChanges } = await render(
      <div style={{ paddingTop: "300px" }}>
        <button type="button" style={{ width: "200px" }}>
          Anchor
        </button>
        <qui-popover placement="top-start" offset="lg" sameWidth open>
          Popover content
        </qui-popover>
      </div>,
    );
    await waitForChanges();
    await vi.waitFor(() => {
      const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
      const anchor = anchorIn(root).getBoundingClientRect();
      const panel = queryPartIn(popover, "content").getBoundingClientRect();
      expect(Math.round(panel.bottom)).toBe(Math.round(anchor.top - 16));
      expect(Math.round(panel.width)).toBe(Math.round(anchor.width));
    });
  });

  it("takes other sizes from CSS and does not pass named ones to a popup inside", async () => {
    const { root } = await render(
      <div>
        <button type="button">Anchor</button>
        <qui-popover id="named" maxHeight="sm" open>
          <button type="button">Inner anchor</button>
          <qui-popover id="inner" open>
            <div style={{ height: "200px" }}>Inner</div>
          </qui-popover>
        </qui-popover>
        <qui-popover id="custom" style={{ "--qui-popover-max-height": "90px" }} open>
          <div style={{ height: "200px" }}>Custom</div>
        </qui-popover>
      </div>,
    );
    const maxHeight = (id: string): string =>
      getComputedStyle(queryPartIn(resolveHost(root, `#${id}`), "content")).getPropertyValue(
        "--popover-max-height",
      );
    await expect.poll(() => maxHeight("named")).toBe("160px");
    expect(maxHeight("inner")).toBe("100vh");
    expect(maxHeight("custom")).toBe("90px");
  });

  it("flips to the other side when the preferred side is too small", async () => {
    const { root, waitForChanges } = await render(
      <div style={{ position: "fixed", bottom: "20px", left: "20px" }}>
        <button type="button">Anchor</button>
        <qui-popover open>
          <div style={{ height: "120px" }}>Popover content</div>
        </qui-popover>
      </div>,
    );
    await waitForChanges();
    await vi.waitFor(() => {
      const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
      const anchor = anchorIn(root).getBoundingClientRect();
      const panel = queryPartIn(popover, "content").getBoundingClientRect();
      expect(panel.bottom).toBeLessThanOrEqual(anchor.top);
    });
  });

  it("flips and slides into view when it is too wide for either edge", async () => {
    const width = window.innerWidth - 60;
    const { root, waitForChanges } = await render(
      <div style={{ position: "fixed", bottom: "20px", left: "100px" }}>
        <button type="button">Anchor</button>
        <qui-popover placement="bottom-end" open>
          <div style={{ height: "120px", width: `${width}px` }}>Popover content</div>
        </qui-popover>
      </div>,
    );
    await waitForChanges();
    await vi.waitFor(() => {
      const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
      const panel = queryPartIn(popover, "content").getBoundingClientRect();
      expect(panel.bottom).toBeLessThanOrEqual(anchorIn(root).getBoundingClientRect().top);
      expect(panel.left).toBeGreaterThanOrEqual(0);
      expect(panel.right).toBeLessThanOrEqual(window.innerWidth);
    });
  });

  it("opens beside its anchor with inline-side placements and flips at the edge", async () => {
    const { root, waitForChanges } = await render(
      <div style={{ position: "fixed", top: "200px", left: "200px" }}>
        <button type="button" style={{ width: "40px", height: "40px" }}>
          Anchor
        </button>
        <qui-popover placement="end-end" open>
          <div style={{ width: "120px", height: "80px" }}>Popover content</div>
        </qui-popover>
      </div>,
    );
    const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
    const panel = queryPartIn(popover, "content");
    await vi.waitFor(() => {
      const anchor = anchorIn(root).getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      expect(Math.round(box.left)).toBe(Math.round(anchor.right + 4));
      expect(Math.round(box.bottom)).toBe(Math.round(anchor.bottom));
    });

    popover.placement = "start-start";
    await waitForChanges();
    await vi.waitFor(() => {
      const anchor = anchorIn(root).getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      expect(Math.round(box.right)).toBe(Math.round(anchor.left - 4));
      expect(Math.round(box.top)).toBe(Math.round(anchor.top));
    });

    root.style.left = "10px";
    await vi.waitFor(() => {
      const anchor = anchorIn(root).getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      expect(box.left).toBeGreaterThanOrEqual(anchor.right);
    });
  });

  // Firefox 162 mirrors inline alignment when the section and page directions differ.
  it.skipIf(navigator.userAgent.includes("Firefox"))(
    "follows section direction for inline-side placements",
    async () => {
      const { root, waitForChanges } = await render(
        <div dir="rtl" style={{ position: "fixed", top: "120px", left: "200px" }}>
          <button type="button" style={{ width: "40px", height: "40px" }}>
            Anchor
          </button>
          <qui-popover placement="end-end" open>
            <div style={{ width: "120px", height: "80px" }}>Popover content</div>
          </qui-popover>
        </div>,
      );
      await waitForChanges();
      await vi.waitFor(() => {
        const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
        const panel = queryPartIn(popover, "content").getBoundingClientRect();
        const anchor = anchorIn(root).getBoundingClientRect();
        expect(Math.round(panel.right)).toBe(Math.round(anchor.left - 4));
        expect(Math.round(panel.bottom)).toBe(Math.round(anchor.bottom));
      });
    },
  );

  // Firefox 162 mirrors the alignment when the section and page directions differ.
  it.skipIf(navigator.userAgent.includes("Firefox"))(
    "follows the direction of its section, not the page",
    async () => {
      const { root, waitForChanges } = await render(
        <div dir="rtl" style={{ position: "fixed", top: "20px", left: "40px" }}>
          <button type="button">Anchor</button>
          <qui-popover placement="bottom-end" open>
            <div style={{ width: "200px" }}>Popover content</div>
          </qui-popover>
        </div>,
      );
      await waitForChanges();
      await vi.waitFor(() => {
        const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
        const panel = queryPartIn(popover, "content").getBoundingClientRect();
        expect(Math.round(panel.left)).toBe(
          Math.round(anchorIn(root).getBoundingClientRect().left),
        );
      });
    },
  );

  it("shrinks and scrolls when neither side has room", async () => {
    const { root, waitForChanges } = await render(
      <div style={{ position: "fixed", top: "80px", left: "20px" }}>
        <button type="button">Anchor</button>
        <qui-popover open>
          <div style={{ minHeight: "3000px" }}>Popover content</div>
        </qui-popover>
      </div>,
    );
    await waitForChanges();
    const content = queryPartIn(resolveHost<HTMLQuiPopoverElement>(root, "qui-popover"), "content");

    await expect
      .poll(() => content.getBoundingClientRect().bottom)
      .toBeLessThanOrEqual(window.innerHeight);
    expect(content.getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
    expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
    // The Firefox runner forces `scrollbar-width: none`, so check the color.
    expect(getComputedStyle(content).scrollbarColor).not.toBe("auto");
  });
});

describe("qui-popover focus", () => {
  it("focuses autofocus content when it opens", async () => {
    const { root, waitForChanges } = await render(
      <div>
        <button type="button">Anchor</button>
        <qui-popover>
          <button type="button">First</button>
          <button type="button" autofocus>
            Second
          </button>
        </qui-popover>
      </div>,
    );

    resolveHost<HTMLQuiPopoverElement>(root, "qui-popover").open = true;
    await waitForChanges();

    expect(document.activeElement).toBe(root.querySelector("[autofocus]"));
  });
});

describe("qui-popover that starts open", () => {
  // The browser itself focuses the first `autofocus` element of a page, so render twice.
  it.each(["first", "second"])("focuses autofocus content on the %s render", async () => {
    const { root } = await render(
      <div>
        <button type="button">Anchor</button>
        <qui-popover open>
          <button type="button" autofocus>
            Inside
          </button>
        </qui-popover>
      </div>,
    );

    await expect.poll(() => document.activeElement).toBe(root.querySelector("[autofocus]"));
  });

  it.each(["qui-card", "qui-field"])("focuses autofocus content inside a %s", async (tag) => {
    const { root } = await render(
      h(
        tag,
        {},
        <button type="button">Anchor</button>,
        <qui-popover open>
          <button type="button" autofocus>
            Inside
          </button>
        </qui-popover>,
      ),
    );

    await expect.poll(() => document.activeElement).toBe(root.querySelector("[autofocus]"));
  });

  it("leaves focus alone without autofocus content", async () => {
    const { root } = await render(
      <div>
        <button type="button">Anchor</button>
        <qui-popover open>
          <button type="button">Inside</button>
        </qui-popover>
      </div>,
    );
    const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
    await expect.poll(() => queryPartIn(popover, "content").matches(":popover-open")).toBe(true);

    expect(popover.contains(document.activeElement)).toBe(false);
  });
});

describe("qui-popover colors", () => {
  it("applies surface and border color custom properties", async () => {
    const { root } = await render(
      <div>
        <button type="button">Anchor</button>
        <qui-popover open>Popover content</qui-popover>
      </div>,
    );
    const popover = resolveHost<HTMLQuiPopoverElement>(root, "qui-popover");
    const panel = queryPartIn(popover, "content");

    popover.style.setProperty("--qui-popover-surface-color", "rgb(1, 2, 3)");
    popover.style.setProperty("--qui-popover-border-color", "rgb(4, 5, 6)");

    expect(getComputedStyle(panel).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(panel).borderTopColor).toBe("rgb(4, 5, 6)");
  });
});
