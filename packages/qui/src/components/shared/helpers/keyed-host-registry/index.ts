/** Tracks one entry per key and tells its owner after they change. */
export class KeyedHostRegistry<TEntry> {
  private readonly entries = new Map<string, TEntry>();
  private readonly onChange?: () => void;
  private notifying = false;

  constructor(onChange?: () => void) {
    this.onChange = onChange;
  }

  /** The returned function removes only this entry, so a stale call cannot drop its successor. */
  register(key: string, entry: TEntry): () => void {
    this.entries.set(key, entry);
    this.changed();
    return () => {
      if (this.entries.get(key) === entry) {
        this.entries.delete(key);
        this.changed();
      }
    };
  }

  /** Parts of a group register together, so they share one notification. */
  protected changed(): void {
    if (this.notifying || this.onChange === undefined) {
      return;
    }
    this.notifying = true;
    queueMicrotask(() => {
      this.notifying = false;
      this.onChange?.();
    });
  }

  get(key: string): TEntry | undefined {
    return this.entries.get(key);
  }

  values(): TEntry[] {
    return [...this.entries.values()];
  }
}
