import { vi } from "vitest";

const PRECEDING = 2;
const FOLLOWING = 4;

interface Ordered {
  readonly order: number;
}

/**
 * A fake trigger button that doubles as its own host. `order` stands in for
 * document position so registries can sort without a DOM.
 */
export function fakeTrigger(order: number, extra: Record<string, unknown> = {}) {
  return {
    order,
    disabled: false,
    focus: vi.fn(),
    compareDocumentPosition(this: Ordered, other: Ordered): number {
      if (this.order === other.order) {
        return 0;
      }
      // Unit tests run without DOM globals, so use the raw bitmask values.
      return this.order < other.order ? FOLLOWING : PRECEDING;
    },
    ...extra,
  };
}
