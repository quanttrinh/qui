import { describe, expect, h, it, render } from "@stencil/vitest";
import { userEvent } from "vitest/browser";

import {
  queryControl,
  queryHost,
  queryPartIn,
  resolveHost,
} from "../../../tests/test-utils/component";
import { expectFocusedDeep } from "../../../tests/test-utils/interactions";

async function mountHorizontal(options: { width?: string; collapse?: "partial" | "all" } = {}) {
  const { width = "520px", collapse = "partial" } = options;
  const { root, waitForChanges } = await render(
    <div>
      <div id="wrap" style={{ width }}>
        <qui-overflow collapse={collapse}>
          <qui-button slot="trigger" variant="text" iconOnly accessibleLabel="More">
            ⋯
          </qui-button>
          <qui-button id="one">Action One</qui-button>
          <qui-button id="two" variant="outlined">
            Action Two
          </qui-button>
          <hr id="sep" />
          <qui-button id="three" variant="tonal">
            Action Three
          </qui-button>
          <qui-switch id="sw">Auto-save</qui-switch>
        </qui-overflow>
      </div>
      <button id="after" type="button" style={{ marginInlineStart: "400px" }}>
        After
      </button>
    </div>,
  );
  const wrap = queryHost(root, "#wrap");
  const host = resolveHost<HTMLQuiOverflowElement>(root, "qui-overflow");
  const popover = queryPartIn(host, "popover");
  const trigger = queryHost<HTMLQuiButtonElement>(host, "[slot=trigger]");
  const triggerBtn = queryControl<HTMLButtonElement>(trigger, "button");
  return {
    root,
    wrap,
    host,
    popover,
    trigger,
    triggerBtn,
    waitForChanges,
    slotOf: (id: string) => queryHost(host, `#${id}`).getAttribute("slot"),
    isOpen: () => popover.matches(":popover-open"),
  };
}

describe("qui-overflow", () => {
  it("hides trigger when all items fit, overflows partially, degrades to all, and restores", async () => {
    const { wrap, host, slotOf, triggerBtn } = await mountHorizontal({ width: "700px" });
    const events: { overflow: string; count: number }[] = [];
    host.addEventListener("overflowchange", (event) => events.push(event.detail));

    await expect
      .poll(() => host.shadowRoot?.querySelector("[part=root]")?.hasAttribute("data-measured"))
      .toBe(true);
    expect(triggerBtn.checkVisibility()).toBe(false);
    expect(slotOf("one")).toBeNull();
    expect(slotOf("sw")).toBeNull();

    // Narrow enough to overflow trailing items while keeping at least one inline.
    wrap.style.width = "260px";
    await expect.poll(() => slotOf("sw")).toBe("overflow");
    expect(slotOf("one")).toBeNull();
    expect(triggerBtn.checkVisibility()).toBe(true);

    // Narrow enough that even the first item plus trigger does not fit.
    wrap.style.width = "80px";
    await expect.poll(() => slotOf("one")).toBe("overflow");
    expect(slotOf("two")).toBe("overflow");
    expect(slotOf("three")).toBe("overflow");
    expect(slotOf("sw")).toBe("overflow");
    expect(events.at(-1)).toEqual({ overflow: "all", count: 4 });

    // Widen back so everything fits inline again.
    wrap.style.width = "700px";
    await expect.poll(() => slotOf("sw")).toBeNull();
    expect(triggerBtn.checkVisibility()).toBe(false);
    expect(events.at(-1)).toEqual({ overflow: "none", count: 0 });
  });

  it("collapses every item at once in hamburger (all) mode", async () => {
    const { wrap, host, slotOf, triggerBtn } = await mountHorizontal({
      width: "700px",
      collapse: "all",
    });

    await expect
      .poll(() => host.shadowRoot?.querySelector("[part=root]")?.hasAttribute("data-measured"))
      .toBe(true);
    expect(slotOf("one")).toBeNull();
    expect(triggerBtn.checkVisibility()).toBe(false);

    wrap.style.width = "320px";
    await expect.poll(() => slotOf("one")).toBe("overflow");
    expect(slotOf("two")).toBe("overflow");
    expect(slotOf("three")).toBe("overflow");
    expect(slotOf("sw")).toBe("overflow");
    // Internal separator stays visible inside the popover when everything overflows.
    expect(slotOf("sep")).toBe("overflow");
    expect(triggerBtn.checkVisibility()).toBe(true);

    wrap.style.width = "700px";
    await expect.poll(() => slotOf("one")).toBeNull();
    expect(triggerBtn.checkVisibility()).toBe(false);
  });

  it("prunes boundary, leading, trailing, and consecutive separators", async () => {
    const { root } = await render(
      <div>
        <div id="wrap" style={{ width: "600px" }}>
          <qui-overflow>
            <qui-button slot="trigger" iconOnly accessibleLabel="More">
              ⋯
            </qui-button>
            <hr id="lead" />
            <qui-button id="a">First Item</qui-button>
            <hr id="s1" />
            <hr id="s2" />
            <qui-button id="b">Second Item</qui-button>
            <hr id="trail" />
          </qui-overflow>
        </div>
      </div>,
    );
    const host = resolveHost<HTMLQuiOverflowElement>(root, "qui-overflow");
    const slotOf = (id: string) => queryHost(host, `#${id}`).getAttribute("slot");

    await expect.poll(() => slotOf("lead")).toBe("none");
    expect(slotOf("s1")).toBeNull();
    expect(slotOf("s2")).toBe("none");
    expect(slotOf("trail")).toBe("none");

    // Overflow the second item; `s1` is now on the boundary and must be hidden.
    queryHost(root, "#wrap").style.width = "180px";
    await expect.poll(() => slotOf("b")).toBe("overflow");
    expect(slotOf("s1")).toBe("none");
  });

  it("supports arbitrary controls, preserves switch state, stretches buttons, and closes on link/Escape/outside/focusout", async () => {
    const { root } = await render(
      <div>
        <div id="wrap" style={{ width: "160px" }}>
          <qui-overflow collapse="all">
            <qui-button slot="trigger" iconOnly accessibleLabel="Menu">
              ☰
            </qui-button>
            <qui-button id="btn">Stretch Action</qui-button>
            <qui-switch id="sw">Live mode</qui-switch>
            <a id="lnk" href="#section">
              Go to section
            </a>
          </qui-overflow>
        </div>
        <button id="after" type="button" style={{ marginInlineStart: "400px" }}>
          After
        </button>
      </div>,
    );
    const host = resolveHost<HTMLQuiOverflowElement>(root, "qui-overflow");
    const popover = queryPartIn(host, "popover");
    const triggerBtn = queryControl<HTMLButtonElement>(queryHost(host, "[slot=trigger]"), "button");
    const sw = queryHost<HTMLQuiSwitchElement>(host, "#sw");
    const btn = queryControl<HTMLButtonElement>(queryHost(host, "#btn"), "button");

    await expect.poll(() => queryHost(host, "#btn").getAttribute("slot")).toBe("overflow");
    await userEvent.click(triggerBtn);
    await expect.poll(() => popover.matches(":popover-open")).toBe(true);
    await expect.poll(() => triggerBtn.getAttribute("aria-expanded")).toBe("true");
    // Button stretches to fill the popover row.
    expect(Math.round(btn.getBoundingClientRect().width)).toBe(
      Math.round(queryHost(host, "#btn").getBoundingClientRect().width),
    );

    // Toggle switch without closing popover.
    await userEvent.click(queryControl(sw, "label"));
    expect(await sw.getChecked()).toBe(true);
    expect(popover.matches(":popover-open")).toBe(true);

    // Widen so switch returns inline while preserving its checked state.
    queryHost(root, "#wrap").style.width = "600px";
    await expect.poll(() => sw.getAttribute("slot")).toBeNull();
    expect(await sw.getChecked()).toBe(true);
    expect(popover.matches(":popover-open")).toBe(false);

    // Collapse again and verify link click closes popover.
    queryHost(root, "#wrap").style.width = "160px";
    await expect.poll(() => sw.getAttribute("slot")).toBe("overflow");
    await userEvent.click(triggerBtn);
    await expect.poll(() => popover.matches(":popover-open")).toBe(true);
    await userEvent.click(queryHost(host, "#lnk"));
    expect(popover.matches(":popover-open")).toBe(false);

    // Escape closes and returns focus to the trigger.
    triggerBtn.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => popover.matches(":popover-open")).toBe(true);
    await userEvent.keyboard("{Escape}");
    expect(popover.matches(":popover-open")).toBe(false);
    expectFocusedDeep(triggerBtn);

    // Outside click and focusout close the popover.
    await host.show();
    await expect.poll(() => popover.matches(":popover-open")).toBe(true);
    await userEvent.click(queryHost(root, "#after"));
    expect(popover.matches(":popover-open")).toBe(false);

    await host.show();
    await expect.poll(() => popover.matches(":popover-open")).toBe(true);
    btn.focus();
    queryHost<HTMLButtonElement>(root, "#after").focus();
    expect(popover.matches(":popover-open")).toBe(false);
  });

  it("keeps keyboard focus valid when focused items move across the overflow boundary", async () => {
    const { wrap, host, popover, triggerBtn, slotOf } = await mountHorizontal({ width: "700px" });
    const threeBtn = queryControl<HTMLButtonElement>(queryHost(host, "#three"), "button");

    await expect
      .poll(() => host.shadowRoot?.querySelector("[part=root]")?.hasAttribute("data-measured"))
      .toBe(true);
    threeBtn.focus();
    expectFocusedDeep(threeBtn);

    // Overflowing the focused inline item moves focus to the trigger.
    wrap.style.width = "260px";
    await expect.poll(() => slotOf("three")).toBe("overflow");
    expectFocusedDeep(triggerBtn);

    // Open popover, focus item #three, then widen so it returns inline.
    await userEvent.click(triggerBtn);
    await expect.poll(() => popover.matches(":popover-open")).toBe(true);
    threeBtn.focus();
    wrap.style.width = "700px";
    await expect.poll(() => slotOf("three")).toBeNull();
    expect(popover.matches(":popover-open")).toBe(false);
    expectFocusedDeep(threeBtn);
  });

  it("recalculates when children are added dynamically or renamed", async () => {
    const { root } = await render(
      <div id="wrap" style={{ width: "260px" }}>
        <qui-overflow>
          <qui-button slot="trigger" iconOnly accessibleLabel="More">
            ⋯
          </qui-button>
          <qui-button id="one">One</qui-button>
          <qui-button id="two">Two</qui-button>
        </qui-overflow>
      </div>,
    );
    const host = resolveHost<HTMLQuiOverflowElement>(root, "qui-overflow");
    await expect.poll(() => queryHost(host, "#two").getAttribute("slot")).toBeNull();

    const extra = document.createElement("qui-button");
    extra.id = "three";
    extra.textContent = "A very long third action";
    host.append(extra);

    await expect.poll(() => extra.getAttribute("slot")).toBe("overflow");

    extra.textContent = "Three";
    await expect.poll(() => extra.getAttribute("slot")).toBeNull();
  });

  it("overflows vertically with height and max-height without cascading collapse, opening beside the rail", async () => {
    const { root } = await render(
      <div id="wrap" style={{ position: "fixed", top: "40px", left: "40px", width: "140px" }}>
        <qui-overflow orientation="vertical" style={{ maxHeight: "140px" }}>
          <qui-button slot="trigger" variant="text" iconOnly accessibleLabel="More tools">
            ⋯
          </qui-button>
          <qui-button id="t1">Tool 1</qui-button>
          <qui-button id="t2">Tool 2</qui-button>
          <qui-button id="t3">Tool 3</qui-button>
          <qui-button id="t4">Tool 4</qui-button>
        </qui-overflow>
      </div>,
    );
    const host = resolveHost<HTMLQuiOverflowElement>(root, "qui-overflow");
    const popover = queryPartIn(host, "popover");
    const triggerBtn = queryControl<HTMLButtonElement>(queryHost(host, "[slot=trigger]"), "button");
    const slotOf = (id: string) => queryHost(host, `#${id}`).getAttribute("slot");

    await expect.poll(() => slotOf("t4")).toBe("overflow");
    // Must not cascade down to zero inline items under max-height.
    expect(slotOf("t1")).toBeNull();
    expect(slotOf("t2")).toBeNull();

    await userEvent.click(triggerBtn);
    await expect.poll(() => popover.matches(":popover-open")).toBe(true);
    expect(popover.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      triggerBtn.getBoundingClientRect().right,
    );

    host.style.maxHeight = "300px";
    await expect.poll(() => slotOf("t4")).toBeNull();

    // Also works with definite `height` shrinking and growing.
    host.style.maxHeight = "";
    host.style.height = "120px";
    await expect.poll(() => slotOf("t4")).toBe("overflow");
    expect(slotOf("t1")).toBeNull();

    host.style.height = "260px";
    await expect.poll(() => slotOf("t4")).toBeNull();
  });

  it("handles horizontal RTL overflow", async () => {
    const { root } = await render(
      <div dir="rtl" id="wrap" style={{ width: "220px" }}>
        <qui-overflow>
          <qui-button slot="trigger" iconOnly accessibleLabel="More">
            ⋯
          </qui-button>
          <qui-button id="r1">First Action</qui-button>
          <qui-button id="r2">Second Action</qui-button>
          <qui-button id="r3">Third Action</qui-button>
        </qui-overflow>
      </div>,
    );
    const host = resolveHost<HTMLQuiOverflowElement>(root, "qui-overflow");
    await expect.poll(() => queryHost(host, "#r3").getAttribute("slot")).toBe("overflow");
    expect(queryHost(host, "#r1").getAttribute("slot")).toBeNull();
  });
});
