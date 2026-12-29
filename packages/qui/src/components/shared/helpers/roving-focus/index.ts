import { KeyedHostRegistry } from "../keyed-host-registry";

/** A focusable control registered with a composite widget. */
export interface RovingEntry {
  readonly value: string;
  /** The component host, which carries the document position. */
  readonly host: HTMLElement;
  /** The control inside the host's shadow root. */
  readonly control: HTMLButtonElement | HTMLInputElement;
}

interface MoveOptions {
  delta: 1 | -1;
  loop?: boolean;
}

interface KeyOptions {
  /** Limits arrow keys to one axis. Both axes move when omitted. */
  orientation?: "horizontal" | "vertical";
  loop?: boolean;
}

/**
 * The next index in a list of `length` entries, or `undefined` when the move is
 * blocked at an edge. A missing current index (`-1`) selects the nearest edge.
 */
export function moveIndex(
  length: number,
  current: number,
  { delta, loop = false }: MoveOptions,
): number | undefined {
  if (length === 0) {
    return undefined;
  }
  const next = current === -1 && delta < 0 ? length - 1 : current + delta;
  if (next >= 0 && next < length) {
    return next;
  }
  return loop ? (next + length) % length : undefined;
}

/** Resolves an arrow key to a direction, mirroring left and right in RTL. */
export function arrowDelta(
  key: string,
  orientation?: "horizontal" | "vertical",
  rtl = false,
): 1 | -1 | undefined {
  const vertical = key === "ArrowDown" || key === "ArrowUp";
  if (!vertical && key !== "ArrowLeft" && key !== "ArrowRight") {
    return undefined;
  }
  if (orientation !== undefined && vertical !== (orientation === "vertical")) {
    return undefined;
  }
  return key === "ArrowDown" || key === (rtl ? "ArrowLeft" : "ArrowRight") ? 1 : -1;
}

/** `Node.DOCUMENT_POSITION_FOLLOWING`, inlined so unit tests need no DOM globals. */
const FOLLOWING = 4;

/** Focusable controls of a composite widget, navigated in document order. */
export class RovingFocusRegistry extends KeyedHostRegistry<RovingEntry> {
  // Stencil v5.0.0-rc.27's lazy build gives a subclass without a constructor an
  // empty one, which drops the arguments. Remove this once that is fixed.
  // oxlint-disable-next-line no-useless-constructor
  constructor(onChange?: () => void) {
    super(onChange);
  }

  add(value: string, host: HTMLElement, control: RovingEntry["control"]): () => void {
    return this.register(value, { value, host, control });
  }

  /** Enabled entries in document order. */
  enabled(): RovingEntry[] {
    return this.values()
      .filter(({ control }) => !control.disabled)
      .toSorted((left, right) =>
        left.host.compareDocumentPosition(right.host) & FOLLOWING ? -1 : 1,
      );
  }

  /** The widget's single tab stop: the selected entry, or the first enabled one. */
  tabStop(selected: string | undefined): RovingEntry | undefined {
    const entries = this.enabled();
    return entries.find(({ value }) => value === selected) ?? entries[0];
  }

  /**
   * The entry an Arrow, Home, or End key moves to from `value`. Claims the
   * event for every navigation key, even when the move is blocked at an edge.
   */
  fromKey(
    event: KeyboardEvent,
    value: string,
    { orientation, loop }: KeyOptions = {},
  ): RovingEntry | undefined {
    // Modified arrows belong to the browser, e.g. Alt+Left goes back.
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return undefined;
    }
    const target = event.currentTarget as Element | null;
    const rtl = target?.matches(":dir(rtl)") ?? false;
    const delta = arrowDelta(event.key, orientation, rtl);
    if (delta === undefined && event.key !== "Home" && event.key !== "End") {
      return undefined;
    }
    event.preventDefault();
    const entries = this.enabled();
    if (delta === undefined) {
      return event.key === "Home" ? entries[0] : entries.at(-1);
    }
    const current = entries.findIndex((entry) => entry.value === value);
    const next = moveIndex(entries.length, current, { delta, loop });
    return next === undefined ? undefined : entries[next];
  }
}
