/** The DOM property types backing each emulated ARIA reflection property. */
interface AriaReflectionProperties {
  ariaActiveDescendantElement: Element | null;
  ariaControlsElements: readonly Element[] | null;
  ariaDescribedByElements: readonly Element[] | null;
  ariaErrorMessageElements: readonly Element[] | null;
  ariaLabelledByElements: readonly Element[] | null;
}

/** ARIA element reflection properties emulated by {@link createReflectionElement}. */
export type AriaReflectionProperty = keyof AriaReflectionProperties;

/** A minimal `HTMLElement` fake whose reflection properties may be absent. */
export type FakeReflectionElement = HTMLElement & Partial<AriaReflectionProperties>;

/** Defines `properties` when `supported`; otherwise acts like a browser without ARIA reflection. */
export function createReflectionElement(
  supported: boolean,
  properties: readonly AriaReflectionProperty[],
): FakeReflectionElement {
  const element = supported
    ? Object.fromEntries(properties.map((property) => [property, undefined]))
    : {};
  return element as unknown as FakeReflectionElement;
}

export function fakeTarget(id: string): HTMLElement {
  return { id } as unknown as HTMLElement;
}
