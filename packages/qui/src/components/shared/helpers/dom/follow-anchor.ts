import type { Placement } from "@floating-ui/dom";

const BLOCK_PLACEMENTS: readonly Placement[] = [
  "bottom-start",
  "bottom-end",
  "top-start",
  "top-end",
];

function floatingPlacement(panel: HTMLElement, raw: string | undefined): Placement {
  const block = BLOCK_PLACEMENTS.find((known) => known === raw);
  if (block !== undefined) {
    return block;
  }
  const rtl = panel.matches(":dir(rtl)");
  switch (raw) {
    case "end-start": {
      return rtl ? "left-start" : "right-start";
    }
    case "end-end": {
      return rtl ? "left-end" : "right-end";
    }
    case "start-start": {
      return rtl ? "right-start" : "left-start";
    }
    case "start-end": {
      return rtl ? "right-end" : "left-end";
    }
    default: {
      return "bottom-start";
    }
  }
}

/** Whether the browser has the final version of CSS anchor positioning. */
function hasNativeAnchors(): boolean {
  return CSS.supports("position-anchor", "normal");
}

function pixels(style: CSSStyleDeclaration, property: string): number {
  return Number.parseFloat(style.getPropertyValue(property)) || 0;
}

/** Repeats what the `anchored` style does natively, until the panel closes. */
async function follow(panel: HTMLElement, anchor: Element): Promise<void> {
  const { autoUpdate, computePosition, flip, offset, shift, size } =
    await import("@floating-ui/dom");
  if (!panel.matches(":popover-open")) {
    return;
  }

  const update = async (): Promise<void> => {
    // A removed popover closes without an event.
    if (!panel.matches(":popover-open")) {
      stop();
      return;
    }
    const { noFlip, placement, sameWidth } = panel.dataset;
    const style = getComputedStyle(panel);
    const padding = pixels(style, "--popover-padding");
    const { x, y } = await computePosition(anchor, panel, {
      strategy: "fixed",
      placement: floatingPlacement(panel, placement),
      middleware: [
        offset(pixels(style, "--popover-offset")),
        flip({ mainAxis: noFlip === undefined, padding }),
        shift({ padding }),
        size({
          padding,
          apply: ({ availableHeight, rects }) => {
            const limit = `max(0px, ${availableHeight}px)`;
            panel.style.maxHeight = `min(var(--popover-max-height), ${limit})`;
            panel.style.width = sameWidth === undefined ? "" : `${rects.reference.width}px`;
          },
        }),
      ],
    });
    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
    panel.style.opacity = "";
  };

  const stop = autoUpdate(anchor, panel, () => {
    void update();
  });
  panel.addEventListener("beforetoggle", stop, { once: true });
}

/** Keeps an opening popover next to its anchor in browsers without CSS anchor positioning. */
export function followAnchor(panel: HTMLElement, anchor: Element | null | undefined): void {
  if (anchor === null || anchor === undefined || hasNativeAnchors()) {
    return;
  }
  // Some browsers have an early version, which would move the panel too.
  panel.style.setProperty("position-area", "none");
  panel.style.setProperty("position-try-fallbacks", "none");
  panel.style.inset = "0 auto auto 0";
  panel.style.maxHeight = "";
  // Out of sight until it is in place. Unlike `visibility`, this keeps it focusable.
  panel.style.opacity = "0";
  follow(panel, anchor).catch((error: unknown) => {
    panel.style.opacity = "";
    reportError(error);
  });
}
