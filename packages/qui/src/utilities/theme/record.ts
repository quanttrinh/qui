/** Builds a complete `Record` from a key tuple. */
export function buildRecord<Keys extends readonly string[], Value>(
  keys: Keys,
  createValue: (key: Keys[number]) => Value,
): Record<Keys[number], Value> {
  return Object.fromEntries(keys.map((key) => [key, createValue(key)])) as Record<
    Keys[number],
    Value
  >;
}
