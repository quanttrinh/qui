/** Tracks one entry per key and reports every change to its owner. */
export class KeyedHostRegistry<TEntry> {
  private readonly entries = new Map<string, TEntry>();
  private readonly onChange?: () => void;

  constructor(onChange?: () => void) {
    this.onChange = onChange;
  }

  /**
   * Registers `entry` under `key`, replacing any previous one. The returned
   * function removes this entry only, so a stale call cannot drop its successor.
   */
  register(key: string, entry: TEntry): () => void {
    this.entries.set(key, entry);
    this.onChange?.();
    return () => {
      if (this.entries.get(key) === entry) {
        this.entries.delete(key);
        this.onChange?.();
      }
    };
  }

  get(key: string): TEntry | undefined {
    return this.entries.get(key);
  }

  values(): TEntry[] {
    return [...this.entries.values()];
  }
}
