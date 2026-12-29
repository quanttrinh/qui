/** These report a non-negative `tabIndex` but cannot receive focus. */
const NOT_TABBABLE_SELECTOR =
  ":disabled, a:not([href]):not([tabindex]), area:not([href]):not([tabindex])";

/** Whether anything in the subtree can take focus, including inside open shadow roots. */
export function hasFocusableDescendant(root: ParentNode): boolean {
  for (const element of root.children) {
    if (!element.matches("[hidden], [inert]")) {
      // A nested tab panel's own tab stop is not content.
      const isTabPanel = element.getAttribute("part") === "panel";
      if (
        !isTabPanel &&
        element instanceof HTMLElement &&
        element.tabIndex >= 0 &&
        !element.matches(NOT_TABBABLE_SELECTOR)
      ) {
        return true;
      }
      if (hasFocusableDescendant(element)) {
        return true;
      }
      if (element.shadowRoot !== null && hasFocusableDescendant(element.shadowRoot)) {
        return true;
      }
    }
  }
  return false;
}
