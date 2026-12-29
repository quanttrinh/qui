/** Matches the `state` duration and `fitted` easing tokens. */
const DURATION = 180;
const EASING = "cubic-bezier(0.2, 0, 0, 1)";
/** How far the leading and trailing edges run ahead of and behind the duration. */
const LEAD = 0.88;
const TRAIL = 1.12;

/**
 * Slides the plate from one tab to the next. CSS anchors the plate to the
 * selected tab, so each edge only animates a margin from the old tab's edge back
 * to zero. The edge facing the new tab arrives first, which stretches the plate
 * slightly. CSS alone is not enough: Firefox does not animate anchor changes.
 */
export function glide(plate: HTMLElement, from: Element, to: Element): void {
  for (const animation of plate.getAnimations()) {
    if (animation.id === "glide") {
      animation.cancel();
    }
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const start = from.getBoundingClientRect();
  const end = to.getBoundingClientRect();
  const edges = {
    marginLeft: start.left - end.left,
    marginRight: end.right - start.right,
    marginTop: start.top - end.top,
    marginBottom: end.bottom - start.bottom,
  };
  for (const [margin, offset] of Object.entries(edges)) {
    // A margin is positive on the edge that moves toward the new tab, and negative on the
    // one still stretched back to the old tab.
    if (offset !== 0) {
      plate.animate(
        { [margin]: [`${offset}px`, "0px"] },
        { duration: DURATION * (offset > 0 ? LEAD : TRAIL), easing: EASING, id: "glide" },
      );
    }
  }
}
