/**
 * Test-only fakes for ARIA element reflection.
 *
 * The fakes implement only the DOM surface used by the ARIA helpers, so they
 * stay safe to import from Node-based unit tests without touching a document.
 */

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

/**
 * Creates a minimal element fake. When `supported` is true, `properties` are
 * defined (as `undefined`) so `property in element` reflection checks succeed;
 * otherwise the fake behaves like an environment without ARIA reflection.
 */
export function createReflectionElement(
  supported: boolean,
  properties: readonly AriaReflectionProperty[],
): FakeReflectionElement {
  const element = supported
    ? Object.fromEntries(properties.map((property) => [property, undefined]))
    : {};
  return element as unknown as FakeReflectionElement;
}

/** Creates a minimal element fake that only carries an `id`. */
export function fakeTarget(id: string): HTMLElement {
  return { id } as unknown as HTMLElement;
}
