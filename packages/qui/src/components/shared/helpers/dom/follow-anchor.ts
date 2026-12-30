import type { PopoverPlacement } from "../../styles/anchored";

const PLACEMENTS: readonly PopoverPlacement[] = [
  "bottom-start",
  "bottom-end",
  "top-start",
  "top-end",
];

/** Whether the browser has the final version of CSS anchor positioning. */
function hasNativeAnchors(): boolean {
  return CSS.supports("position-anchor", "normal");
}

function pixels(style: CSSStyleDeclaration, property: string, fallback: number): number {
  const value = Number.parseFloat(style.getPropertyValue(property));
  return Number.isNaN(value) ? fallback : value;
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
    const padding = pixels(style, "--qui-popover-padding", 8);
    const { x, y } = await computePosition(anchor, panel, {
      strategy: "fixed",
      placement: PLACEMENTS.find((known) => known === placement) ?? "bottom-start",
      middleware: [
        offset(pixels(style, "--qui-popover-offset", 4)),
        flip({ mainAxis: noFlip === undefined, padding }),
        shift({ padding }),
        size({
          padding,
          apply: ({ availableHeight, rects }) => {
            const limit = `max(0px, ${availableHeight}px)`;
            panel.style.maxHeight = `min(var(--qui-popover-max-height, 100vh), ${limit})`;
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
