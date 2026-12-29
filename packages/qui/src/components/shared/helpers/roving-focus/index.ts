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

/** `undefined` when the move is blocked at an edge. A current index of `-1` starts from the nearest edge. */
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
  /** Sorting is slow, and every part of a group asks for the order after each change. */
  private sorted?: RovingEntry[];

  // oxlint-disable-next-line no-useless-constructor -- Stencil 5.0.0-rc.27's lazy build otherwise drops the arguments.
  constructor(onChange?: () => void) {
    super(onChange);
  }

  /** An element that moves in the document registers again. */
  protected override changed(): void {
    this.sorted = undefined;
    super.changed();
  }

  add(value: string, host: HTMLElement, control: RovingEntry["control"]): () => void {
    return this.register(value, { value, host, control });
  }

  private get ordered(): RovingEntry[] {
    this.sorted ??= this.values().toSorted((left, right) =>
      left.host.compareDocumentPosition(right.host) & FOLLOWING ? -1 : 1,
    );
    return this.sorted;
  }

  /** Enabled entries in document order. */
  enabled(): RovingEntry[] {
    return this.ordered.filter(({ control }) => !control.disabled);
  }

  /** The widget's single tab stop: the selected entry, or the first enabled one. */
  tabStop(selected: string | undefined): RovingEntry | undefined {
    const entry = selected === undefined ? undefined : this.get(selected);
    return entry?.control.disabled === false
      ? entry
      : this.ordered.find(({ control }) => !control.disabled);
  }

  /** The entry a navigation key moves to. Claims the event even when blocked at an edge. */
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
