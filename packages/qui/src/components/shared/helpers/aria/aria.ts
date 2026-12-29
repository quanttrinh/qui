/** ARIA element reflection properties that reference a list of elements. */
type AriaElementListProperty =
  | "ariaLabelledByElements"
  | "ariaDescribedByElements"
  | "ariaErrorMessageElements"
  | "ariaControlsElements";

/**
 * Assigns an element-list ARIA relationship through element reflection, which
 * reaches targets in light DOM and ancestor shadow trees. Unchanged targets are
 * skipped so components can re-apply relationships after every render.
 *
 * Stencil's server DOM has no reflection, so relationships are wired on
 * hydration; an IDREF could not cross the shadow boundary anyway.
 */
function setAriaElementList(
  element: HTMLElement,
  targets: readonly Element[],
  property: AriaElementListProperty,
): void {
  if (!(property in element)) {
    return;
  }
  const current = element[property] ?? [];
  if (current.length === targets.length && targets.every((target, i) => current[i] === target)) {
    return;
  }
  element[property] = [...targets];
}

/** Sets `ariaLabelledByElements`. */
function setAriaLabelledBy(element: HTMLElement, targets: readonly Element[]): void {
  setAriaElementList(element, targets, "ariaLabelledByElements");
}

/** Sets `ariaDescribedByElements`. */
function setAriaDescribedBy(element: HTMLElement, targets: readonly Element[]): void {
  setAriaElementList(element, targets, "ariaDescribedByElements");
}

/** Sets `ariaErrorMessageElements`. */
function setAriaErrorMessage(element: HTMLElement, targets: readonly Element[]): void {
  setAriaElementList(element, targets, "ariaErrorMessageElements");
}

/** Sets `ariaControlsElements`. */
function setAriaControls(element: HTMLElement, targets: readonly Element[]): void {
  setAriaElementList(element, targets, "ariaControlsElements");
}

export { setAriaControls, setAriaDescribedBy, setAriaErrorMessage, setAriaLabelledBy };
