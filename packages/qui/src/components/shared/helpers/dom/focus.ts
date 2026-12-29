/** Waits a microtask, so a pending render can attach the element first. */
export async function focusElement(
  element: HTMLElement | undefined,
  options?: FocusOptions,
): Promise<void> {
  await Promise.resolve();
  if (!element || !element.isConnected) {
    return;
  }
  element.focus(options);
}
