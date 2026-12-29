interface StencilElement extends HTMLElement {
  componentOnReady(): Promise<unknown>;
}

/** Waits for the first render. Properties set before it can be lost. */
export async function ready(element: StencilElement): Promise<void> {
  await customElements.whenDefined(element.localName);
  await element.componentOnReady();
}
