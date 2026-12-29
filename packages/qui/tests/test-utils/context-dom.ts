/** DOM helpers for the context protocol tests. */
export const contextDocument: Document = document;

export function createElement(tagName = "div"): HTMLElement {
  return contextDocument.createElement(tagName);
}

/** Creates `provider -> consumer` attached to the document. */
export function createTree(): { provider: HTMLElement; consumer: HTMLElement } {
  const provider = createElement();
  const consumer = createElement();
  provider.append(consumer);
  contextDocument.body.append(provider);
  return { provider, consumer };
}

/** Creates a host inside a shadow root and returns it with its shadow host. */
export function createShadowTree(): { host: HTMLElement; shadowHost: HTMLElement } {
  const shadowHost = createElement();
  contextDocument.body.append(shadowHost);
  const host = createElement();
  shadowHost.attachShadow({ mode: "open" }).append(host);
  return { host, shadowHost };
}

export function cleanup(...elements: HTMLElement[]): void {
  for (const element of elements) {
    element.remove();
  }
}
