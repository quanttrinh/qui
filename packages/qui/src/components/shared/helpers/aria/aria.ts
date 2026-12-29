/** ARIA element reflection properties that reference a list of elements. */
type AriaElementListProperty =
  | "ariaLabelledByElements"
  | "ariaDescribedByElements"
  | "ariaErrorMessageElements"
  | "ariaControlsElements";

/** Element reflection reaches across shadow roots, unlike IDREFs. The server DOM lacks it. */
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

function setAriaLabelledBy(element: HTMLElement, targets: readonly Element[]): void {
  setAriaElementList(element, targets, "ariaLabelledByElements");
}

function setAriaDescribedBy(element: HTMLElement, targets: readonly Element[]): void {
  setAriaElementList(element, targets, "ariaDescribedByElements");
}

function setAriaErrorMessage(element: HTMLElement, targets: readonly Element[]): void {
  setAriaElementList(element, targets, "ariaErrorMessageElements");
}

function setAriaControls(element: HTMLElement, targets: readonly Element[]): void {
  setAriaElementList(element, targets, "ariaControlsElements");
}

export { setAriaControls, setAriaDescribedBy, setAriaErrorMessage, setAriaLabelledBy };
