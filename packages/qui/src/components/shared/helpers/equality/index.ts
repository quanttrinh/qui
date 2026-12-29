function isPlain(value: unknown): value is Record<string, unknown> {
  return (
    Array.isArray(value) ||
    (typeof value === "object" &&
      value !== null &&
      Object.getPrototypeOf(value) === Object.prototype)
  );
}

/** Compares two values, or the entries of two arrays or plain objects, without recursion. */
export function shallowEqual(previous: unknown, next: unknown): boolean {
  if (Object.is(previous, next)) {
    return true;
  }
  if (!isPlain(previous) || !isPlain(next)) {
    return false;
  }
  const keys = Object.keys(previous);
  return (
    keys.length === Object.keys(next).length &&
    keys.every((key) => key in next && Object.is(previous[key], next[key]))
  );
}
