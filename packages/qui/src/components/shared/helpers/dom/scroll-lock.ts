const locks = new WeakMap<Document, number>();

/** Counts owners, because several modals can be open at once. Releasing twice is safe. */
export function lockDocumentScroll(document: Document): () => void {
  locks.set(document, (locks.get(document) ?? 0) + 1);
  document.documentElement.dataset.quiScrollLocked = "";

  let active = true;
  return () => {
    if (!active) {
      return;
    }
    active = false;
    const remaining = (locks.get(document) ?? 1) - 1;
    if (remaining <= 0) {
      locks.delete(document);
      delete document.documentElement.dataset.quiScrollLocked;
      return;
    }
    locks.set(document, remaining);
  };
}
