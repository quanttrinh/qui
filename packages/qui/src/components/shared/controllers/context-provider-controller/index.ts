import type { Context, ContextProviderHandle } from "../../context";
import type { ReactiveControllerHost } from "../reactive-controller";

import { provideContext } from "../../context";
import { ReactiveControllerBase } from "../reactive-controller";

/**
 * Publishes a context value from the host while it is connected, and retires
 * it on disconnect so descendants fall back to a more distant provider.
 */
export class ContextProviderController<Value> extends ReactiveControllerBase {
  private readonly context: Context<unknown, Value>;
  private readonly value: () => Value;
  private handle?: ContextProviderHandle<Value>;

  constructor(host: ReactiveControllerHost, context: Context<unknown, Value>, value: () => Value) {
    super(host);
    this.context = context;
    this.value = value;
  }

  /** Wakes subscribers after the provided object changed in place. */
  notify(): void {
    this.handle?.notify();
  }

  hostConnected(): void {
    this.provide();
  }

  /** Providing again before the first render answers consumers that asked early. */
  hostWillLoad(): void {
    this.provide();
  }

  hostDisconnected(): void {
    this.handle?.clear();
    this.handle = undefined;
  }

  private provide(): void {
    this.handle = provideContext(this.hostElement, this.context, this.value());
  }
}
