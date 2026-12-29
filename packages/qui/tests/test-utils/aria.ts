import { expect } from "vitest";

/** ARIA element-reflection properties that hold an ordered list of elements. */
type AriaElementProperty =
  | "ariaControlsElements"
  | "ariaDescribedByElements"
  | "ariaErrorMessageElements"
  | "ariaLabelledByElements";

/** Expected elements keyed by ARIA element-reflection property. */
export type AriaExpectations = Partial<Record<AriaElementProperty, readonly Element[]>>;

export type AriaLinkDirection = "controls" | "describedby" | "labelledby";

const linkedProperties: Record<AriaLinkDirection, AriaElementProperty> = {
  controls: "ariaControlsElements",
  describedby: "ariaDescribedByElements",
  labelledby: "ariaLabelledByElements",
};

const linkedAttributes: Record<AriaLinkDirection, string> = {
  controls: "aria-controls",
  describedby: "aria-describedby",
  labelledby: "aria-labelledby",
};

const ariaElementProperties = [
  "ariaControlsElements",
  "ariaDescribedByElements",
  "ariaErrorMessageElements",
  "ariaLabelledByElements",
] as const satisfies readonly AriaElementProperty[];

function ariaElements(element: Element, property: AriaElementProperty): Element[] {
  const value: unknown = Reflect.get(element, property);
  if (value === null || value === undefined) {
    return [];
  }
  // Chromium's reflected list is array-like but not always an array.
  return [...(value as Iterable<Element>)];
}

export function expectAriaElements(element: Element, expected: AriaExpectations): void {
  for (const property of ariaElementProperties) {
    const elements = expected[property];
    if (elements !== undefined) {
      expect(ariaElements(element, property), `${property} on ${element.tagName}`).toEqual(
        elements,
      );
    }
  }
}

/** Uses element reflection when available, and the IDREF attribute otherwise. */
export function expectLinked(
  element: Element,
  target: Element,
  direction: AriaLinkDirection,
): void {
  const property = linkedProperties[direction];
  const reflected = ariaElements(element, property);
  if (reflected.length > 0) {
    expect(reflected, `${property} on ${element.tagName}`).toEqual([target]);
    return;
  }

  expect(element.getAttribute(linkedAttributes[direction])).toBe(target.id);
}
