import type { MixedInCtor } from "@stencil/core";

export interface ContextProviderMixinInstance {
  readonly hostElement: HTMLElement;
  componentShouldUpdate?(changes?: Record<string, { newVal: unknown; oldVal: unknown }>): boolean;
}

/** Prop changes skip the render, so every prop that `render()` reads needs a watcher that calls `requestUpdate()`. */
const ContextProviderMixin = (Base: MixedInCtor): MixedInCtor<ContextProviderMixinInstance> =>
  class extends Base implements ContextProviderMixinInstance {
    declare readonly hostElement: HTMLElement;

    componentShouldUpdate(
      _changes?: Record<string, { newVal: unknown; oldVal: unknown }>,
    ): boolean {
      return !this.hostElement.isConnected;
    }
  };

export { ContextProviderMixin };
