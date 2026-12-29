import type { ReactiveControllerHost } from "../reactive-controller";

import { ReactiveControllerBase } from "../reactive-controller";

export interface ControlledControllerOptions<TValue> {
  getValue: () => TValue | undefined;
  getDefaultValue?: () => TValue | undefined;
  /** Used when neither a controlled nor a default value is available. */
  getFallback: () => TValue;
  onChange: (value: TValue) => void;
  /** Clones a value before storing it, e.g. for arrays. */
  copy?: (value: TValue) => TValue;
}

/** Base for a value that is controlled by a prop, or kept internally while the prop is unset. */
export abstract class ControlledControllerBase<TValue> extends ReactiveControllerBase {
  private readonly stateOptions: ControlledControllerOptions<TValue>;
  private current: TValue;
  private initial: TValue;

  constructor(host: ReactiveControllerHost, options: ControlledControllerOptions<TValue>) {
    super(host);
    this.stateOptions = options;
    this.current = this.copy(options.getFallback());
    this.initial = this.current;
  }

  get value(): TValue {
    return this.stateOptions.getValue() ?? this.current;
  }

  get initialValue(): TValue {
    return this.initial;
  }

  hostWillLoad(): void {
    const initial = this.copy(
      this.stateOptions.getDefaultValue?.() ??
        this.stateOptions.getValue() ??
        this.stateOptions.getFallback(),
    );
    this.initial = initial;
    this.current = initial;
  }

  /** Restores the initial value without emitting a change event. */
  reset(): void {
    const previous = this.value;
    this.current = this.copy(this.initial);
    this.onValueChanged(previous, this.current);
  }

  /** Restores an external value without emitting a change event. */
  restore(value: TValue): void {
    const previous = this.value;
    this.current = this.copy(value);
    this.onValueChanged(previous, this.current);
  }

  /** Replaces the internal state, notifies, and schedules a render. */
  protected commit(value: TValue): void {
    const previous = this.value;
    this.current = this.copy(value);
    this.stateOptions.onChange(this.current);
    this.onValueChanged(previous, this.current);
  }

  /** Renders the host by default. Context-only hosts override it to notify their parts instead. */
  protected onValueChanged(_previous: TValue, _next: TValue): void {
    this.requestUpdate();
  }

  private copy(value: TValue): TValue {
    return this.stateOptions.copy?.(value) ?? value;
  }
}
